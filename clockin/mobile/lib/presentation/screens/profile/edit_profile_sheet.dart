import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/config/theme.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/user_service.dart';
import '../../../core/state/data_sync.dart';
import '../../widgets/app_sheet.dart';
import '../../widgets/avatar.dart';
import '../../widgets/custom_input_field.dart';
import '../../widgets/dialogs.dart';

/// Opens the profile editor. Saving tells the other screens through DataSync.
Future<void> showEditProfileSheet(BuildContext context) async {
  final user = await UserService().getUserData();
  if (!context.mounted) return;
  await showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (_) => _EditProfileSheet(user: user),
  );
}

/// Lets the user pick a new photo and saves it. Returns its URL, or null if
/// they cancelled or it failed (the error is already shown).
Future<String?> pickAndSaveProfilePhoto(BuildContext context) async {
  try {
    final picked = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 800, maxHeight: 800);
    if (picked == null) return null;
    final prefs = await SharedPreferences.getInstance();
    final urls = await ApiService.uploadImages(prefs.getString('token') ?? '', [File(picked.path)]);
    if (urls.isEmpty) throw Exception('Failed to upload image');
    await UserService().updateCurrentUser({'profilePicture': urls.first});
    if (context.mounted) showAppSnack(context, 'Profile picture updated');
    return urls.first;
  } catch (e) {
    if (context.mounted) showAppSnack(context, 'Failed to upload: ${friendlyError(e)}');
    return null;
  }
}

class _EditProfileSheet extends StatefulWidget {
  final Map<String, dynamic> user;
  const _EditProfileSheet({required this.user});

  @override
  State<_EditProfileSheet> createState() => _EditProfileSheetState();
}

class _EditProfileSheetState extends State<_EditProfileSheet> {
  final _formKey = GlobalKey<FormState>();
  String _field(String key) => (widget.user[key] ?? '').toString();

  late final _firstNameCtrl = TextEditingController(text: _field('firstName'));
  late final _lastNameCtrl = TextEditingController(text: _field('lastName'));
  late final _usernameCtrl = TextEditingController(text: _field('username'));
  late final _emailCtrl = TextEditingController(text: _field('email'));
  late final _bioCtrl = TextEditingController(text: _field('bio'));
  late String _picture = _field('profilePicture');
  bool _saving = false;
  bool _uploading = false;

  @override
  void dispose() {
    _firstNameCtrl.dispose();
    _lastNameCtrl.dispose();
    _usernameCtrl.dispose();
    _emailCtrl.dispose();
    _bioCtrl.dispose();
    super.dispose();
  }

  Future<void> _changePhoto() async {
    final sync = context.read<DataSync>();
    setState(() => _uploading = true);
    final url = await pickAndSaveProfilePhoto(context);
    if (url != null) sync.bump();
    if (!mounted) return;
    setState(() {
      _uploading = false;
      _picture = url ?? _picture;
    });
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final sync = context.read<DataSync>();
    setState(() => _saving = true);
    try {
      await UserService().updateCurrentUser({
        'firstName': _firstNameCtrl.text.trim(),
        'lastName': _lastNameCtrl.text.trim(),
        'username': _usernameCtrl.text.trim(),
        'email': _emailCtrl.text.trim(),
        'bio': _bioCtrl.text.trim(),
      });
      sync.bump();
      if (!mounted) return;
      Navigator.pop(context);
      showAppSnack(context, 'Profile updated');
    } catch (e) {
      if (!mounted) return;
      setState(() => _saving = false);
      showAppSnack(context, friendlyError(e));
    }
  }

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    String? required(String? v) => (v == null || v.trim().isEmpty) ? 'Required' : null;
    final name = '${_firstNameCtrl.text} ${_lastNameCtrl.text}'.trim();
    return Form(
      key: _formKey,
      child: AppSheet(
        title: 'Edit profile',
        actionLabel: 'Save',
        actionLoading: _saving,
        onAction: _save,
        children: [
          Center(
            child: Stack(
              children: [
                Avatar(imageUrl: _picture, name: name.isEmpty ? _usernameCtrl.text : name, radius: 44),
                if (_uploading)
                  Positioned.fill(
                    child: Container(
                      decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.4), shape: BoxShape.circle),
                      child: const Center(child: CircularProgressIndicator(color: Colors.white)),
                    ),
                  ),
              ],
            ),
          ),
          Center(
            child: TextButton.icon(
              onPressed: _uploading ? null : _changePhoto,
              icon: const Icon(Icons.photo_camera_outlined, size: 18),
              label: const Text('Change photo'),
            ),
          ),
          const SizedBox(height: 12),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: AppTextField(
                  controller: _firstNameCtrl,
                  label: 'First name',
                  textCapitalization: TextCapitalization.words,
                  textInputAction: TextInputAction.next,
                  validator: required,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: AppTextField(
                  controller: _lastNameCtrl,
                  label: 'Last name',
                  textCapitalization: TextCapitalization.words,
                  textInputAction: TextInputAction.next,
                  validator: required,
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          AppTextField(
            controller: _usernameCtrl,
            label: 'Username',
            prefixIcon: Icons.alternate_email_rounded,
            textInputAction: TextInputAction.next,
            validator: required,
          ),
          const SizedBox(height: 20),
          AppTextField(
            controller: _bioCtrl,
            label: 'Bio',
            hint: 'A little about you',
            minLines: 2,
            maxLines: 4,
            textCapitalization: TextCapitalization.sentences,
            inputFormatters: [LengthLimitingTextInputFormatter(160)],
          ),
          const SizedBox(height: 20),
          AppTextField(
            controller: _emailCtrl,
            label: 'Email',
            prefixIcon: Icons.mail_outline_rounded,
            keyboardType: TextInputType.emailAddress,
            textInputAction: TextInputAction.done,
            onSubmitted: (_) => _save(),
            validator: (v) {
              if (v == null || v.trim().isEmpty) return 'Required';
              if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(v.trim())) return 'Invalid email';
              return null;
            },
          ),
          const SizedBox(height: 12),
          Text(
            'Others see your name, username, photo and bio. Your email stays private.',
            style: context.tt.bodySmall?.copyWith(color: cs.onSurfaceVariant),
          ),
        ],
      ),
    );
  }
}

import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../config/constants.dart';

class UserService {
  Map<String, dynamic> data = {};

  Future<Map<String, dynamic>> loginUser(String username, String password) async {
    final String base = (host.isEmpty) ? 'http://localhost:8000' : host;
    final uri = Uri.parse('$base/api/users/login');
    final response = await http.post(
      uri,
      body: {'username': username, 'password': password},
    );

    if (response.statusCode == 200) {
      data = jsonDecode(response.body);
      return data;
    } else {
      final body = response.body.isNotEmpty ? response.body : '<empty body>';
      throw Exception('Login failed (${response.statusCode}) at ${uri.toString()}: $body');
    }
  }

  // Register user via API
  Future<Map<String, dynamic>> registerUser({
    required String firstName,
    required String lastName,
    // required String age,
    // required String gender,
    // required String contactNumber,
    required String email,
    required String username,
    // required String address,
    // String? type,
    // bool? isActive,
    String? password,
  }) async {
    final response = await http.post(
      Uri.parse('$host/api/users/'),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: {
        'firstName': firstName,
        'lastName': lastName,
        // 'age': age,
        // 'gender': gender,
        // 'contactNumber': contactNumber,
        'email': email,
        'username': username,
        // 'address': address,
        // if (type != null) 'type': type,
        // if (isActive != null) 'isActive': isActive.toString(),
        if (password != null) 'password': password,
      },
    );

    if (response.statusCode == 200 || response.statusCode == 201) {
      final data = jsonDecode(response.body) as Map<String, dynamic>;
      return data;
    } else {
      throw Exception('Registration failed: ${response.statusCode} ${response.body}');
    }
  }

  // Save data into SharedPreferences
  Future<void> saveUserData(Map<String, dynamic> userData) async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    // Some APIs wrap the user in { user: {..}, token: '...' }
    final user = (userData['user'] is Map) ? (userData['user'] as Map).cast<String, dynamic>() : userData;

    // Try multiple common token keys
    final possibleToken = (
      userData['token'] ??
      user['token'] ??
      userData['accessToken'] ??
      user['accessToken'] ??
      userData['access_token'] ??
      user['access_token'] ??
      userData['jwt'] ??
      user['jwt'] ??
      userData['authorization'] ??
      user['authorization'] ??
      ''
    ).toString();
    await prefs.setString('token', possibleToken);

    // IDs can be returned as _id or id
    final dynamicId = (user['_id'] ?? user['id'] ?? '').toString();
    await prefs.setString('id', dynamicId);
    await prefs.setString('firstName', (user['firstName'] ?? '').toString());
    await prefs.setString('lastName', (user['lastName'] ?? '').toString());
    await prefs.setString('username', (user['username'] ?? '').toString());
    await prefs.setString('email', (user['email'] ?? '').toString());
    // await prefs.setString('age', (user['age'] ?? '').toString());
    // await prefs.setString('gender', (user['gender'] ?? '').toString());
    // await prefs.setString('contactNumber', (user['contactNumber'] ?? '').toString());
    // await prefs.setString('address', (user['address'] ?? '').toString());
    // await prefs.setString('type', (user['type'] ?? '').toString());
    // await prefs.setBool('isActive', (user['isActive'] ?? true) == true);
    // Profile picture, theme and notification settings come back from the
    // backend on /users and PUT /users/:id; cache them so they survive restarts.
    if ((user['profilePicture'] ?? '').toString().isNotEmpty) {
      await prefs.setString('profilePicture', user['profilePicture'].toString());
    }
    // The login response has neither of these, so only touch them when present
    if (user.containsKey('bio')) await prefs.setString('bio', (user['bio'] ?? '').toString());
    if (user.containsKey('isPrivate')) await prefs.setBool('isPrivate', user['isPrivate'] == true);
    if ((user['theme'] ?? '').toString().isNotEmpty) {
      await prefs.setString('theme', user['theme'].toString());
    }
    if (user['notificationSettings'] is Map) {
      await prefs.setString('notificationSettings', jsonEncode(user['notificationSettings']));
    }
    // Optional: profile picture fields if backend provides
    if (user.containsKey('profilePictureUrl')) {
      await prefs.setString('profilePictureUrl', (user['profilePictureUrl'] ?? '').toString());
    }
    if (user.containsKey('profilePicturePath')) {
      await prefs.setString('profilePicturePath', (user['profilePicturePath'] ?? '').toString());
    }
  }

  // Retrieve User Data from SharedPreferences
  Future<Map<String, dynamic>> getUserData() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    Map<String, dynamic>? notificationSettings;
    try {
      final raw = prefs.getString('notificationSettings');
      if (raw != null && raw.isNotEmpty) {
        notificationSettings = (jsonDecode(raw) as Map).cast<String, dynamic>();
      }
    } catch (_) {}
    return {
      'profilePicture': prefs.getString('profilePicture') ?? '',
      'bio': prefs.getString('bio') ?? '',
      'isPrivate': prefs.getBool('isPrivate') ?? false,
      'theme': prefs.getString('theme') ?? 'system',
      'notificationSettings': notificationSettings,
      'token': prefs.getString('token') ?? '',
      'id': prefs.getString('id') ?? '',
      'firstName': prefs.getString('firstName') ?? '',
      'lastName': prefs.getString('lastName') ?? '',
      'username': prefs.getString('username') ?? '',
      'email': prefs.getString('email') ?? '',
      // 'age': prefs.getString('age') ?? '',
      // 'gender': prefs.getString('gender') ?? '',
      // 'contactNumber': prefs.getString('contactNumber') ?? '',
      // 'address': prefs.getString('address') ?? '',
      // 'type': prefs.getString('type') ?? '',
      // 'isActive': prefs.getBool('isActive') ?? true,
      'profilePictureUrl': prefs.getString('profilePictureUrl') ?? '',
      'profilePicturePath': prefs.getString('profilePicturePath') ?? '',
    };
  }

  // Check if User is Logged In?
  Future<bool> isLoggedIn() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    return prefs.getString('token') != null;
  }

  // True when a saved token exists and its JWT `exp` claim is still in the future.
  Future<bool> hasValidSession() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token') ?? '';
      final parts = token.split('.');
      if (parts.length != 3) return false;
      final payload = jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(parts[1]))));
      final exp = (payload is Map) ? payload['exp'] : null;
      if (exp is! num) return false;
      final expiry = DateTime.fromMillisecondsSinceEpoch(exp.toInt() * 1000);
      return expiry.isAfter(DateTime.now().add(const Duration(minutes: 1)));
    } catch (_) {
      return false;
    }
  }

  // Logout and Clear User Data
  Future<void> logout() async {
    SharedPreferences prefs = await SharedPreferences.getInstance();
    // Preserve hidden task keys and the device theme choice across logout
    final hiddenSnapshots = <String, List<String>>{};
    for (final k in prefs.getKeys()) {
      if (k.startsWith('hidden_')) {
        hiddenSnapshots[k] = prefs.getStringList(k) ?? const <String>[];
      }
    }
    final themeMode = prefs.getString('theme_mode');
    final timeFormat = prefs.getString('time_format');
    await prefs.clear();
    // Restore preserved hidden_* keys
    for (final entry in hiddenSnapshots.entries) {
      await prefs.setStringList(entry.key, entry.value);
    }
    if (themeMode != null) await prefs.setString('theme_mode', themeMode);
    if (timeFormat != null) await prefs.setString('time_format', timeFormat);
  }

  Future<Map<String, dynamic>> updateUser({
    required String token,
    required String id,
    required Map<String, dynamic> updates,
  }) async {
    final uri = Uri.parse('$host/api/users/$id');
    final res = await http.put(
      uri,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
      body: jsonEncode(updates),
    );
    if (res.statusCode == 200) {
      final decoded = jsonDecode(res.body);
      return (decoded is Map) ? decoded.cast<String, dynamic>() : {'data': decoded};
    } else {
      final body = res.body.isNotEmpty ? res.body : '<empty body>';
      throw Exception('Failed to update user: ${res.statusCode} $body');
    }
  }

  /// Saves changes to the logged-in user's account and refreshes the cached copy.
  Future<void> updateCurrentUser(Map<String, dynamic> updates) async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('token') ?? '';
    final id = prefs.getString('id') ?? '';
    if (token.isEmpty || id.isEmpty) throw Exception('You are not logged in. Please log in again.');
    final user = await updateUser(token: token, id: id, updates: updates);
    await saveUserData({'user': user, 'token': token});
  }

  // The logged-in user's own account
  Future<Map<String, dynamic>?> getMe(String token) async {
    if (token.isEmpty) return null;
    final uri = Uri.parse('$host/api/users/me');
    final res = await http.get(uri, headers: {
      'Authorization': 'Bearer $token',
    });
    if (res.statusCode == 200) {
      final decoded = jsonDecode(res.body);
      if (decoded is Map) return decoded.cast<String, dynamic>();
      return {'data': decoded};
    }
    return null;
  }

  // Refresh the logged-in user from the backend and cache it on the device
  Future<Map<String, dynamic>?> fetchAndCacheCurrentUser() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('token') ?? '';
    final me = await getMe(token);
    if (me == null || me.isEmpty) return null;
    await saveUserData({'user': me, 'token': token});
    return me;
  }
}

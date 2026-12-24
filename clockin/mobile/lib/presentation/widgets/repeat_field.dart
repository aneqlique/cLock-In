import 'package:flutter/material.dart';
import '../../core/config/theme.dart';
import '../../core/models/task_series.dart';
import '../../core/utils/date_utils.dart';
import 'app_sheet.dart';

/// "Repeat" section of the task sheet. A null [value] means the task doesn't repeat.
class RepeatField extends StatelessWidget {
  final RepeatRule? value;

  /// The day the task sits on; the end date can't be earlier.
  final DateTime day;
  final ValueChanged<RepeatRule?> onChanged;
  const RepeatField({super.key, required this.value, required this.day, required this.onChanged});

  void _setDays(Set<int> days) => onChanged(RepeatRule(days: days, endDate: value?.endDate));

  Future<void> _pickEnd(BuildContext context) async {
    final first = DateTime(day.year, day.month, day.day);
    final current = value!.endDate;
    final picked = await showDatePicker(
      context: context,
      initialDate: current != null && !current.isBefore(first) ? current : DateTime(day.year, day.month, day.day + 30),
      firstDate: first,
      lastDate: DateTime(day.year + 5, day.month, day.day),
      helpText: 'Repeat until',
    );
    if (picked != null) onChanged(RepeatRule(days: value!.days, endDate: picked));
  }

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final rule = value;
    return SheetSection(
      padding: const EdgeInsets.fromLTRB(16, 8, 8, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.repeat_rounded, color: cs.onSurfaceVariant),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Repeat', style: context.tt.titleSmall),
                    Text(
                      rule == null
                          ? 'Add this task again on other days'
                          : rule.days.isEmpty
                              ? 'Pick at least one day'
                              : rule.label,
                      style: context.tt.bodySmall?.copyWith(color: cs.onSurfaceVariant),
                    ),
                  ],
                ),
              ),
              Switch(
                value: rule != null,
                onChanged: (on) => onChanged(on ? const RepeatRule(days: RepeatRule.everyDay) : null),
              ),
            ],
          ),
          AnimatedSize(
            duration: const Duration(milliseconds: 200),
            child: rule == null
                ? const SizedBox(width: double.infinity)
                : Padding(
                    padding: const EdgeInsets.only(top: 8, right: 8),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            for (final (label, days) in const [
                              ('Every day', RepeatRule.everyDay),
                              ('Weekdays', RepeatRule.weekdays),
                              ('Weekends', RepeatRule.weekend),
                            ])
                              _preset(context, label, days, RepeatRule.sameDays(rule.days, days)),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            for (var d = 1; d <= 7; d++)
                              Expanded(
                                child: Center(
                                  child: _DayDot(
                                    weekday: d,
                                    selected: rule.days.contains(d),
                                    onTap: () => _setDays(
                                      rule.days.contains(d) ? ({...rule.days}..remove(d)) : {...rule.days, d},
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                rule.endDate == null ? 'No end date' : 'Until ${formatDayLong(rule.endDate!)}',
                                style: context.tt.bodyMedium,
                              ),
                            ),
                            if (rule.endDate != null)
                              IconButton(
                                tooltip: 'Remove end date',
                                icon: const Icon(Icons.close_rounded, size: 18),
                                onPressed: () => onChanged(RepeatRule(days: rule.days)),
                              ),
                            TextButton(
                              onPressed: () => _pickEnd(context),
                              child: Text(rule.endDate == null ? 'Set end' : 'Change'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _preset(BuildContext context, String label, Set<int> days, bool selected) => ChoiceChip(
        selected: selected,
        showCheckmark: false,
        onSelected: (_) => _setDays(days),
        label: Text(label),
        labelStyle: context.tt.labelLarge?.copyWith(color: selected ? context.cs.onPrimary : context.cs.onSurface),
      );
}

class _DayDot extends StatelessWidget {
  final int weekday;
  final bool selected;
  final VoidCallback onTap;
  const _DayDot({required this.weekday, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final name = weekdayName(weekday);
    return Semantics(
      button: true,
      selected: selected,
      label: name,
      excludeSemantics: true,
      child: InkResponse(
        onTap: onTap,
        radius: 24,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 4),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            width: 36,
            height: 36,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: selected ? cs.primary : Colors.transparent,
              border: Border.all(color: selected ? cs.primary : cs.outlineVariant),
            ),
            child: Text(
              name[0],
              style: context.tt.labelLarge?.copyWith(color: selected ? cs.onPrimary : cs.onSurfaceVariant),
            ),
          ),
        ),
      ),
    );
  }
}

/// Asks whether a change to a repeating task is for one day or all days from now on.
/// Returns true for "this and future", false for "only this one", null if dismissed.
Future<bool?> showRepeatScopeSheet(BuildContext context, {required String title, bool destructive = false}) {
  return showModalBottomSheet<bool>(
    context: context,
    useSafeArea: true,
    builder: (ctx) {
      final color = destructive ? ctx.cs.error : null;
      return SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text(title, style: ctx.tt.titleLarge),
            ),
            ListTile(
              leading: Icon(Icons.today_rounded, color: color),
              title: Text('Only this one', style: TextStyle(color: color)),
              onTap: () => Navigator.pop(ctx, false),
            ),
            ListTile(
              leading: Icon(Icons.repeat_rounded, color: color),
              title: Text('This and future days', style: TextStyle(color: color)),
              subtitle: const Text('Earlier days stay as they are'),
              onTap: () => Navigator.pop(ctx, true),
            ),
            const SizedBox(height: 8),
          ],
        ),
      );
    },
  );
}

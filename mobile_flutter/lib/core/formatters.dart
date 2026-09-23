import 'package:intl/intl.dart';

final _currency = NumberFormat.decimalPattern('fr_FR');
final _date = DateFormat('dd MMMM yyyy', 'fr_FR');

String money(num value) => '${_currency.format(value)} FCFA';
String kwh(num value) =>
    '${NumberFormat.decimalPattern('fr_FR').format(value)} kWh';
String dateLabel(DateTime value) => _date.format(value.toLocal());

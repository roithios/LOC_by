import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'app.dart';
import 'core/formatters.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await loadDateFormats();
  runApp(const ProviderScope(child: CeetConnectApp()));
}

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:ceet_connect_mobile/core/formatters.dart';
import 'package:ceet_connect_mobile/features/dashboard/tenant_dashboard_page.dart';
import 'package:ceet_connect_mobile/features/meters/ceet_repository.dart';
import 'package:ceet_connect_mobile/features/meters/history_page.dart';
import 'package:ceet_connect_mobile/features/meters/models.dart';
import 'package:ceet_connect_mobile/features/meters/reading_entry_page.dart';

const _meter = Submeter(
  id: 'm1',
  concessionId: 'c1',
  name: 'Chambre 3',
  number: 'SC-003',
  concessionName: 'Villa Kégué',
  unitPrice: 125,
  lastIndex: 400,
);

final _date = DateTime.utc(2026, 8, 31, 10);

Future<void> _show(
    WidgetTester tester, Widget page, List<Override> overrides) async {
  tester.view.physicalSize = const Size(800, 1800);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(
      ProviderScope(overrides: overrides, child: MaterialApp(home: page)));
  await tester.pumpAndSettle();
}

void main() {
  setUpAll(loadDateFormats);

  testWidgets('affiche les dates en français', (tester) async {
    expect(dateLabel(_date), '31 août 2026');
  });

  testWidgets("l'historique affiche la date de chaque relevé", (tester) async {
    await _show(
        tester, const MeterHistoryPage(meterId: 'm1', canManagePayment: true), [
      meterHistoryProvider.overrideWith((ref, id) => MeterHistory(
            meter: _meter,
            items: [
              ReadingHistoryItem(
                id: 'r1',
                date: _date,
                oldIndex: 350,
                newIndex: 400,
                consumption: 50,
                unitPrice: 125,
                amountDue: 6250,
                paymentState: 'paye',
                invoiceId: 'f1',
              ),
            ],
          )),
    ]);

    expect(tester.takeException(), isNull);
    expect(find.text('31 août 2026'), findsOneWidget);
  });

  testWidgets('le locataire voit la date de ses factures', (tester) async {
    await _show(tester, const TenantDashboardPage(), [
      tenantDashboardProvider.overrideWith((ref) => TenantDashboard(
            meters: const [_meter],
            invoices: [
              TenantInvoice(
                id: 'f1',
                amountDue: 6250,
                paymentState: 'en_attente',
                date: _date,
                meterId: 'm1',
                meterName: 'Chambre 3',
              ),
            ],
            pendingAmount: 6250,
          )),
    ]);

    expect(tester.takeException(), isNull);
    expect(find.text('31 août 2026'), findsOneWidget);
  });

  testWidgets('la saisie calcule la consommation et le montant',
      (tester) async {
    await _show(tester, const ReadingEntryPage(meterId: 'm1'), [
      meterProvider.overrideWith((ref, id) => _meter),
    ]);

    expect(tester.takeException(), isNull);
    expect(find.text('Valider le relevé'), findsOneWidget);

    await tester.enterText(find.byType(TextFormField), '450,5');
    await tester.pump();

    expect(find.text(kwh(50.5)), findsOneWidget);
    expect(find.text(money(6312.5)), findsOneWidget);
  });
}

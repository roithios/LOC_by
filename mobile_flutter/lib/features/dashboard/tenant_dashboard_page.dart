import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/formatters.dart';
import '../../shared/widgets/common_widgets.dart';
import '../auth/auth_controller.dart';
import '../meters/ceet_repository.dart';
import '../meters/history_page.dart';
import '../meters/models.dart';

class TenantDashboardPage extends ConsumerWidget {
  const TenantDashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashboard = ref.watch(tenantDashboardProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mon électricité'),
        actions: [
          IconButton(
              onPressed: () =>
                  ref.read(authControllerProvider.notifier).logout(),
              icon: const Icon(Icons.logout_rounded))
        ],
      ),
      body: dashboard.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => ErrorPanel(
            message: 'Vos informations sont indisponibles.',
            onRetry: () => ref.invalidate(tenantDashboardProvider)),
        data: (data) => RefreshIndicator(
          onRefresh: () async => ref.invalidate(tenantDashboardProvider),
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(18, 8, 18, 32),
            children: [
              Container(
                padding: const EdgeInsets.all(21),
                decoration: BoxDecoration(
                  gradient: LinearGradient(colors: [
                    Theme.of(context).colorScheme.primary,
                    Theme.of(context).colorScheme.secondary
                  ]),
                  borderRadius: BorderRadius.circular(23),
                ),
                child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('À régler',
                          style: TextStyle(
                              color: Colors.white70,
                              fontWeight: FontWeight.w600)),
                      const SizedBox(height: 5),
                      Text(money(data.pendingAmount),
                          style: const TextStyle(
                              color: Colors.white,
                              fontSize: 29,
                              fontWeight: FontWeight.w900)),
                      const SizedBox(height: 8),
                      const Text(
                          'Consultez le détail de vos factures ci-dessous.',
                          style: TextStyle(color: Colors.white70)),
                    ]),
              ),
              const SizedBox(height: 26),
              Text('Mon compteur',
                  style: Theme.of(context)
                      .textTheme
                      .titleLarge
                      ?.copyWith(fontWeight: FontWeight.w800)),
              const SizedBox(height: 9),
              ...data.meters.map((meter) => Padding(
                    padding: const EdgeInsets.only(bottom: 11),
                    child: _TenantMeterCard(meter: meter),
                  )),
              const SizedBox(height: 17),
              Text('Dernières factures',
                  style: Theme.of(context)
                      .textTheme
                      .titleLarge
                      ?.copyWith(fontWeight: FontWeight.w800)),
              const SizedBox(height: 9),
              if (data.invoices.isEmpty)
                const Card(
                    child: Padding(
                        padding: EdgeInsets.all(20),
                        child: Text('Aucune facture disponible.')))
              else
                ...data.invoices.map((invoice) => Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: _InvoiceCard(invoice: invoice),
                    )),
            ],
          ),
        ),
      ),
    );
  }
}

class _TenantMeterCard extends StatelessWidget {
  const _TenantMeterCard({required this.meter});

  final Submeter meter;

  @override
  Widget build(BuildContext context) => Card(
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: () => Navigator.of(context).push(MaterialPageRoute(
              builder: (_) => MeterHistoryPage(
                  meterId: meter.id, canManagePayment: false))),
          child: Padding(
            padding: const EdgeInsets.all(17),
            child: Row(children: [
              const Icon(Icons.electric_meter_rounded, size: 34),
              const SizedBox(width: 13),
              Expanded(
                  child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                    Text(meter.name,
                        style: const TextStyle(fontWeight: FontWeight.w800)),
                    Text(meter.concessionName),
                    const SizedBox(height: 5),
                    Text(meter.lastIndex == null
                        ? 'Index en attente'
                        : 'Dernier index : ${kwh(meter.lastIndex!)}'),
                  ])),
              const Icon(Icons.chevron_right_rounded),
            ]),
          ),
        ),
      );
}

class _InvoiceCard extends StatelessWidget {
  const _InvoiceCard({required this.invoice});

  final TenantInvoice invoice;

  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.primaryContainer,
                  borderRadius: BorderRadius.circular(13)),
              child: Icon(Icons.receipt_long_outlined,
                  color: Theme.of(context).colorScheme.primary),
            ),
            const SizedBox(width: 12),
            Expanded(
                child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                  Text(invoice.meterName,
                      style: const TextStyle(fontWeight: FontWeight.w800)),
                  Text(dateLabel(invoice.date)),
                  const SizedBox(height: 6),
                  PaymentBadge(isPaid: invoice.isPaid),
                ])),
            Text(money(invoice.amountDue),
                style: const TextStyle(fontWeight: FontWeight.w900)),
          ]),
        ),
      );
}

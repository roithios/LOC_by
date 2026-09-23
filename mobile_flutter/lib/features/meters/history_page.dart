import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/formatters.dart';
import '../../shared/widgets/common_widgets.dart';
import 'ceet_repository.dart';
import 'models.dart';

class MeterHistoryPage extends ConsumerStatefulWidget {
  const MeterHistoryPage(
      {super.key, required this.meterId, required this.canManagePayment});

  final String meterId;
  final bool canManagePayment;

  @override
  ConsumerState<MeterHistoryPage> createState() => _MeterHistoryPageState();
}

class _MeterHistoryPageState extends ConsumerState<MeterHistoryPage> {
  String? _updatingInvoice;

  Future<void> _changeStatus(ReadingHistoryItem item) async {
    final targetPaid = !item.isPaid;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title:
            Text(targetPaid ? 'Confirmer le paiement' : 'Annuler le paiement'),
        content: Text(targetPaid
            ? 'Marquer ${money(item.amountDue)} comme payé ? Un reçu PDF sera généré.'
            : 'Remettre cette facture en attente de paiement ?'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Retour')),
          FilledButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Confirmer')),
        ],
      ),
    );
    if (confirmed != true) return;
    setState(() => _updatingInvoice = item.invoiceId);
    try {
      await ref
          .read(ceetRepositoryProvider)
          .setInvoiceStatus(item.invoiceId, targetPaid);
      ref.invalidate(meterHistoryProvider(widget.meterId));
      ref.invalidate(ownerDashboardProvider);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(readableApiError(error))));
      }
    } finally {
      if (mounted) setState(() => _updatingInvoice = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final history = ref.watch(meterHistoryProvider(widget.meterId));
    return Scaffold(
      appBar: AppBar(title: const Text('Historique détaillé')),
      body: history.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => ErrorPanel(
            message: 'Impossible de charger l’historique.',
            onRetry: () =>
                ref.invalidate(meterHistoryProvider(widget.meterId))),
        data: (data) => RefreshIndicator(
          onRefresh: () async =>
              ref.invalidate(meterHistoryProvider(widget.meterId)),
          child: ListView.separated(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(18),
            itemCount: data.items.length + 1,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              if (index == 0) return _Header(meter: data.meter);
              final item = data.items[index - 1];
              return _HistoryCard(
                item: item,
                interactive: widget.canManagePayment,
                isUpdating: _updatingInvoice == item.invoiceId,
                onStatusTap: () => _changeStatus(item),
              );
            },
          ),
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.meter});

  final Submeter meter;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 4),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(meter.name,
              style: Theme.of(context)
                  .textTheme
                  .headlineSmall
                  ?.copyWith(fontWeight: FontWeight.w800)),
          const SizedBox(height: 3),
          Text('${meter.number} · ${meter.concessionName}'),
        ]),
      );
}

class _HistoryCard extends StatelessWidget {
  const _HistoryCard(
      {required this.item,
      required this.interactive,
      required this.isUpdating,
      required this.onStatusTap});

  final ReadingHistoryItem item;
  final bool interactive;
  final bool isUpdating;
  final VoidCallback onStatusTap;

  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.all(17),
          child:
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Expanded(
                  child: Text(dateLabel(item.date),
                      style: const TextStyle(
                          fontWeight: FontWeight.w800, fontSize: 16))),
              InkWell(
                onTap: interactive && !isUpdating ? onStatusTap : null,
                borderRadius: BorderRadius.circular(99),
                child: isUpdating
                    ? const SizedBox(
                        width: 80,
                        height: 28,
                        child: Center(
                            child: CircularProgressIndicator(strokeWidth: 2)))
                    : PaymentBadge(isPaid: item.isPaid),
              ),
            ]),
            const SizedBox(height: 15),
            Container(
              padding: const EdgeInsets.all(13),
              decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.surfaceContainerHighest,
                  borderRadius: BorderRadius.circular(13)),
              child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _Number(label: 'Ancien index', value: item.oldIndex),
                    const Icon(Icons.arrow_forward_rounded, size: 20),
                    _Number(
                        label: 'Nouvel index',
                        value: item.newIndex,
                        emphasized: true),
                  ]),
            ),
            const SizedBox(height: 14),
            Row(children: [
              Expanded(
                  child: Text('Consommation nette\n${kwh(item.consumption)}',
                      style: Theme.of(context).textTheme.bodyMedium)),
              Expanded(
                  child: Text('Prix unitaire\n${money(item.unitPrice)}/kWh',
                      style: Theme.of(context).textTheme.bodyMedium,
                      textAlign: TextAlign.end)),
            ]),
            const Divider(height: 24),
            Row(children: [
              const Icon(Icons.payments_outlined),
              const SizedBox(width: 8),
              const Expanded(child: Text('Montant total dû')),
              Text(money(item.amountDue),
                  style: Theme.of(context)
                      .textTheme
                      .titleMedium
                      ?.copyWith(fontWeight: FontWeight.w900)),
            ]),
          ]),
        ),
      );
}

class _Number extends StatelessWidget {
  const _Number(
      {required this.label, required this.value, this.emphasized = false});

  final String label;
  final double value;
  final bool emphasized;

  @override
  Widget build(BuildContext context) =>
      Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: Theme.of(context).textTheme.bodySmall),
        Text(value.toStringAsFixed(3),
            style: TextStyle(
                fontWeight: emphasized ? FontWeight.w900 : FontWeight.w700)),
      ]);
}

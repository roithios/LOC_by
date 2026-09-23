import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/formatters.dart';
import '../../shared/widgets/common_widgets.dart';
import 'ceet_repository.dart';
import 'history_page.dart';
import 'models.dart';
import 'reading_entry_page.dart';

class MetersPage extends ConsumerWidget {
  const MetersPage(
      {super.key, required this.concessionId, required this.concessionName});

  final String concessionId;
  final String concessionName;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final meters = ref.watch(submetersProvider(concessionId));
    return Scaffold(
      appBar: AppBar(title: Text(concessionName)),
      body: meters.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => ErrorPanel(
            message: 'Impossible de charger les compteurs.',
            onRetry: () => ref.invalidate(submetersProvider(concessionId))),
        data: (items) => RefreshIndicator(
          onRefresh: () async =>
              ref.invalidate(submetersProvider(concessionId)),
          child: items.isEmpty
              ? ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: const [
                      SizedBox(height: 220),
                      Center(
                          child: Text(
                              'Aucun sous-compteur dans cette concession.'))
                    ])
              : ListView.separated(
                  padding: const EdgeInsets.all(18),
                  itemCount: items.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (_, index) => _MeterCard(meter: items[index]),
                ),
        ),
      ),
    );
  }
}

class _MeterCard extends StatelessWidget {
  const _MeterCard({required this.meter});

  final Submeter meter;

  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.all(17),
          child:
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Expanded(
                  child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                    Text(meter.name,
                        style: const TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 17)),
                    const SizedBox(height: 3),
                    Text(
                        '${meter.number}${meter.tenantName == null ? '' : ' · ${meter.tenantName}'}'),
                  ])),
              IconButton(
                tooltip: 'Historique',
                onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => MeterHistoryPage(
                        meterId: meter.id, canManagePayment: true))),
                icon: const Icon(Icons.history_rounded),
              ),
            ]),
            const Divider(height: 24),
            Row(children: [
              const Icon(Icons.speed_rounded, size: 19),
              const SizedBox(width: 7),
              Text(meter.lastIndex == null
                  ? 'Aucun index : relevé initial requis'
                  : 'Dernier index : ${kwh(meter.lastIndex!)}'),
              const Spacer(),
              Text('${money(meter.unitPrice)}/kWh',
                  style: Theme.of(context).textTheme.labelLarge),
            ]),
            const SizedBox(height: 15),
            FilledButton.icon(
              onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                  builder: (_) => ReadingEntryPage(meterId: meter.id))),
              icon: const Icon(Icons.add_chart_rounded),
              label: const Text('Saisir un relevé'),
            ),
          ]),
        ),
      );
}

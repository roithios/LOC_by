import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/formatters.dart';
import '../../shared/widgets/common_widgets.dart';
import '../auth/auth_controller.dart';
import '../meters/ceet_repository.dart';
import '../meters/meters_page.dart';

class OwnerDashboardPage extends ConsumerWidget {
  const OwnerDashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashboard = ref.watch(ownerDashboardProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Bonjour, propriétaire'),
        actions: [
          IconButton(
            tooltip: 'Se déconnecter',
            onPressed: () => ref.read(authControllerProvider.notifier).logout(),
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
      ),
      body: dashboard.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => ErrorPanel(
            message: 'Le tableau de bord est indisponible.',
            onRetry: () => ref.invalidate(ownerDashboardProvider)),
        data: (data) => RefreshIndicator(
          onRefresh: () async => ref.invalidate(ownerDashboardProvider),
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(18, 6, 18, 32),
            children: [
              Text('Vue d’ensemble',
                  style: Theme.of(context)
                      .textTheme
                      .headlineSmall
                      ?.copyWith(fontWeight: FontWeight.w800)),
              const SizedBox(height: 5),
              Text('Suivez vos encaissements et vos compteurs en un regard.',
                  style: Theme.of(context).textTheme.bodyMedium),
              const SizedBox(height: 18),
              SizedBox(
                height: 150,
                child: Row(children: [
                  Expanded(
                      child: MetricCard(
                          label: 'Total encaissé',
                          value: money(data.totalCollected),
                          icon: Icons.account_balance_wallet_outlined)),
                  const SizedBox(width: 10),
                  Expanded(
                      child: MetricCard(
                          label: 'Impayés',
                          value: money(data.unpaid),
                          icon: Icons.warning_amber_rounded,
                          color: const Color(0xFFF08A24))),
                  const SizedBox(width: 10),
                  Expanded(
                      child: MetricCard(
                          label: 'Compteurs actifs',
                          value: '${data.activeMeters}',
                          icon: Icons.speed_outlined,
                          color: const Color(0xFF5B5CE2))),
                ]),
              ),
              const SizedBox(height: 28),
              Row(children: [
                Expanded(
                    child: Text('Mes concessions',
                        style: Theme.of(context)
                            .textTheme
                            .titleLarge
                            ?.copyWith(fontWeight: FontWeight.w800))),
                TextButton.icon(
                    onPressed: () => ref.invalidate(ownerDashboardProvider),
                    icon: const Icon(Icons.refresh, size: 18),
                    label: const Text('Actualiser')),
              ]),
              const SizedBox(height: 8),
              if (data.concessions.isEmpty)
                const _EmptyConcessions()
              else
                ...data.concessions.map((concession) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Card(
                        clipBehavior: Clip.antiAlias,
                        child: InkWell(
                          onTap: () =>
                              Navigator.of(context).push(MaterialPageRoute(
                            builder: (_) => MetersPage(
                                concessionId: concession.id,
                                concessionName: concession.name),
                          )),
                          child: Padding(
                            padding: const EdgeInsets.all(18),
                            child: Row(children: [
                              Container(
                                width: 48,
                                height: 48,
                                decoration: BoxDecoration(
                                    color: Theme.of(context)
                                        .colorScheme
                                        .primaryContainer,
                                    borderRadius: BorderRadius.circular(15)),
                                child: Icon(Icons.apartment_rounded,
                                    color:
                                        Theme.of(context).colorScheme.primary),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                  child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                    Text(concession.name,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w800,
                                            fontSize: 16)),
                                    const SizedBox(height: 3),
                                    Text(concession.address,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis),
                                    const SizedBox(height: 8),
                                    Text(
                                        '${concession.activeMeters} compteur(s) · ${money(concession.unitPrice)}/kWh',
                                        style: Theme.of(context)
                                            .textTheme
                                            .bodySmall),
                                  ])),
                              const Icon(Icons.chevron_right_rounded),
                            ]),
                          ),
                        ),
                      ),
                    )),
            ],
          ),
        ),
      ),
    );
  }
}

class _EmptyConcessions extends StatelessWidget {
  const _EmptyConcessions();

  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(children: [
            Icon(Icons.home_work_outlined,
                size: 42, color: Theme.of(context).colorScheme.primary),
            const SizedBox(height: 10),
            const Text('Aucune concession enregistrée',
                style: TextStyle(fontWeight: FontWeight.w700)),
            const SizedBox(height: 4),
            const Text('Créez votre première concession depuis la version web.',
                textAlign: TextAlign.center),
          ]),
        ),
      );
}

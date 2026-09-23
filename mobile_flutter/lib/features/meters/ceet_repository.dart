import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import 'models.dart';

final ceetRepositoryProvider = Provider<CeetRepository>(
    (ref) => CeetRepository(ref.watch(apiClientProvider)));

class CeetRepository {
  CeetRepository(this._client);

  final Dio _client;

  Future<OwnerDashboard> ownerDashboard() async {
    final response =
        await _client.get<Map<String, dynamic>>('/dashboard/proprietaire');
    return OwnerDashboard.fromJson(response.data!);
  }

  Future<TenantDashboard> tenantDashboard() async {
    final response =
        await _client.get<Map<String, dynamic>>('/dashboard/locataire');
    return TenantDashboard.fromJson(response.data!);
  }

  Future<List<Submeter>> meters({String? concessionId}) async {
    final response = await _client.get<Map<String, dynamic>>(
      '/sous-compteurs',
      queryParameters:
          concessionId == null ? null : {'concessionId': concessionId},
    );
    return (response.data!['sousCompteurs'] as List<dynamic>)
        .map((item) => Submeter.fromJson(item as Map<String, dynamic>))
        .toList();
  }

  Future<Submeter> meter(String id) async {
    final response =
        await _client.get<Map<String, dynamic>>('/sous-compteurs/$id');
    return Submeter.fromJson(
        response.data!['sousCompteur'] as Map<String, dynamic>);
  }

  Future<MeterHistory> history(String id) async {
    final response = await _client
        .get<Map<String, dynamic>>('/sous-compteurs/$id/historique');
    final data = response.data!;
    return MeterHistory(
      meter: Submeter.fromJson(data['sousCompteur'] as Map<String, dynamic>),
      items: (data['historique'] as List<dynamic>)
          .map((item) =>
              ReadingHistoryItem.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }

  Future<void> submitReading({
    required String meterId,
    required double newIndex,
    File? photo,
  }) async {
    final form = FormData.fromMap({
      'sousCompteurId': meterId,
      'indexValeur': newIndex.toString(),
      'dateReleve': DateTime.now().toUtc().toIso8601String(),
      if (photo != null)
        'photo': await MultipartFile.fromFile(photo.path,
            filename: photo.uri.pathSegments.last),
    });
    await _client.post<void>('/releves', data: form);
  }

  Future<void> setInvoiceStatus(String invoiceId, bool paid) =>
      _client.patch<void>(
        '/factures/$invoiceId/statut',
        data: {'statut': paid ? 'paye' : 'en_attente'},
      );
}

final ownerDashboardProvider = FutureProvider.autoDispose<OwnerDashboard>(
  (ref) => ref.watch(ceetRepositoryProvider).ownerDashboard(),
);
final tenantDashboardProvider = FutureProvider.autoDispose<TenantDashboard>(
  (ref) => ref.watch(ceetRepositoryProvider).tenantDashboard(),
);
final submetersProvider =
    FutureProvider.autoDispose.family<List<Submeter>, String?>(
  (ref, concessionId) =>
      ref.watch(ceetRepositoryProvider).meters(concessionId: concessionId),
);
final meterProvider = FutureProvider.autoDispose.family<Submeter, String>(
  (ref, id) => ref.watch(ceetRepositoryProvider).meter(id),
);
final meterHistoryProvider =
    FutureProvider.autoDispose.family<MeterHistory, String>(
  (ref, id) => ref.watch(ceetRepositoryProvider).history(id),
);

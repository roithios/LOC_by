import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../../core/api_client.dart';
import 'auth_user.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) => AuthRepository(
      ref.watch(apiClientProvider),
      ref.watch(secureStorageProvider),
    ));

class AuthRepository {
  AuthRepository(this._client, this._storage);

  final Dio _client;
  final FlutterSecureStorage _storage;

  Future<AuthUser?> restoreSession() async {
    final token = await _storage.read(key: 'auth_token');
    if (token == null) return null;
    try {
      final response = await _client.get<Map<String, dynamic>>('/auth/me');
      return AuthUser.fromJson(response.data!['user'] as Map<String, dynamic>);
    } catch (_) {
      await logout();
      return null;
    }
  }

  Future<AuthUser> login(
      {required String email, required String password}) async {
    final response =
        await _client.post<Map<String, dynamic>>('/auth/login', data: {
      'email': email,
      'password': password,
    });
    return _saveSession(response.data!);
  }

  Future<AuthUser> register({
    required String fullName,
    required String email,
    required String password,
    required String role,
  }) async {
    final response =
        await _client.post<Map<String, dynamic>>('/auth/register', data: {
      'fullName': fullName,
      'email': email,
      'password': password,
      'role': role,
    });
    return _saveSession(response.data!);
  }

  Future<AuthUser> _saveSession(Map<String, dynamic> payload) async {
    await _storage.write(key: 'auth_token', value: payload['token'] as String);
    return AuthUser.fromJson(payload['user'] as Map<String, dynamic>);
  }

  Future<void> logout() => _storage.delete(key: 'auth_token');
}

import 'package:flutter_test/flutter_test.dart';

import 'package:ceet_connect_mobile/features/meters/models.dart';

void main() {
  group('modèles de relevé', () {
    test('convertit les nombres PostgreSQL sérialisés en chaînes', () {
      final meter = Submeter.fromJson({
        'id': '6cfc8b43-ea8a-4e4a-961d-87c56d4117f1',
        'concession_id': '8e28f72d-7c08-4d0d-bae2-2e5c58c8c537',
        'nom_identifiant': 'Chambre 3',
        'numero_compteur': 'SC-003',
        'concession_nom': 'Villa Kégué',
        'prix_kwh': '125.500',
        'dernier_index': '441.250',
        'derniere_date_releve': '2026-08-31T10:00:00.000Z',
      });

      expect(meter.unitPrice, 125.5);
      expect(meter.lastIndex, 441.25);
      expect(meter.lastReadingAt, DateTime.parse('2026-08-31T10:00:00.000Z'));
    });

    test('identifie le statut payé', () {
      final item = ReadingHistoryItem.fromJson({
        'id': 'a463991b-60a6-4597-9abf-50e7a521a5ea',
        'date': '2026-08-31T10:00:00.000Z',
        'ancien_index': '100',
        'nouveau_index': '150',
        'consommation': '50',
        'prix_unitaire': '100',
        'facture_id': '8088d411-6323-4de5-bcc4-9d9b50dc743d',
        'montant_du': '5000',
        'etat_paiement': 'paye',
      });

      expect(item.isPaid, isTrue);
      expect(item.amountDue, 5000);
    });
  });
}

double asDouble(dynamic value) =>
    value is num ? value.toDouble() : double.tryParse('$value') ?? 0;

DateTime? asDate(dynamic value) =>
    value == null ? null : DateTime.tryParse('$value');

class Concession {
  const Concession({
    required this.id,
    required this.name,
    required this.address,
    required this.unitPrice,
    this.activeMeters = 0,
    this.totalCollected = 0,
    this.unpaid = 0,
  });

  final String id;
  final String name;
  final String address;
  final double unitPrice;
  final int activeMeters;
  final double totalCollected;
  final double unpaid;

  factory Concession.fromJson(Map<String, dynamic> json) => Concession(
        id: json['id'] as String,
        name: json['nom'] as String,
        address: json['adresse'] as String,
        unitPrice: asDouble(json['prix_kwh']),
        activeMeters: (json['compteurs_actifs'] as num?)?.toInt() ?? 0,
        totalCollected: asDouble(json['total_encaisse']),
        unpaid: asDouble(json['impayes']),
      );
}

class Submeter {
  const Submeter({
    required this.id,
    required this.concessionId,
    required this.name,
    required this.number,
    required this.concessionName,
    required this.unitPrice,
    this.tenantName,
    this.lastIndex,
    this.lastReadingAt,
  });

  final String id;
  final String concessionId;
  final String name;
  final String number;
  final String concessionName;
  final double unitPrice;
  final String? tenantName;
  final double? lastIndex;
  final DateTime? lastReadingAt;

  factory Submeter.fromJson(Map<String, dynamic> json) => Submeter(
        id: json['id'] as String,
        concessionId: json['concession_id'] as String? ?? '',
        name: json['nom_identifiant'] as String,
        number: json['numero_compteur'] as String,
        concessionName: json['concession_nom'] as String? ?? '',
        unitPrice: asDouble(json['prix_kwh']),
        tenantName: json['locataire_nom'] as String?,
        lastIndex: json['dernier_index'] == null
            ? null
            : asDouble(json['dernier_index']),
        lastReadingAt: asDate(json['derniere_date_releve']),
      );
}

class ReadingHistoryItem {
  const ReadingHistoryItem({
    required this.id,
    required this.date,
    required this.oldIndex,
    required this.newIndex,
    required this.consumption,
    required this.unitPrice,
    required this.amountDue,
    required this.paymentState,
    required this.invoiceId,
    this.photoUrl,
    this.receiptUrl,
  });

  final String id;
  final DateTime date;
  final double oldIndex;
  final double newIndex;
  final double consumption;
  final double unitPrice;
  final double amountDue;
  final String paymentState;
  final String invoiceId;
  final String? photoUrl;
  final String? receiptUrl;

  bool get isPaid => paymentState == 'paye';

  factory ReadingHistoryItem.fromJson(Map<String, dynamic> json) =>
      ReadingHistoryItem(
        id: json['id'] as String,
        date: DateTime.parse(json['date'] as String),
        oldIndex: asDouble(json['ancien_index']),
        newIndex: asDouble(json['nouveau_index']),
        consumption: asDouble(json['consommation']),
        unitPrice: asDouble(json['prix_unitaire']),
        amountDue: asDouble(json['montant_du']),
        paymentState: json['etat_paiement'] as String,
        invoiceId: json['facture_id'] as String,
        photoUrl: json['photo_url'] as String?,
        receiptUrl: (json['recu_pdf_url'] ?? json['reçu_pdf_url']) as String?,
      );
}

class MeterHistory {
  const MeterHistory({required this.meter, required this.items});

  final Submeter meter;
  final List<ReadingHistoryItem> items;
}

class OwnerDashboard {
  const OwnerDashboard(
      {required this.totalCollected,
      required this.unpaid,
      required this.activeMeters,
      required this.concessions});

  final double totalCollected;
  final double unpaid;
  final int activeMeters;
  final List<Concession> concessions;

  factory OwnerDashboard.fromJson(Map<String, dynamic> json) {
    final kpis = json['kpis'] as Map<String, dynamic>;
    return OwnerDashboard(
      totalCollected: asDouble(kpis['total_encaisse']),
      unpaid: asDouble(kpis['impayes']),
      activeMeters: (kpis['compteurs_actifs'] as num?)?.toInt() ?? 0,
      concessions: (json['concessions'] as List<dynamic>)
          .map((item) => Concession.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }
}

class TenantInvoice {
  const TenantInvoice({
    required this.id,
    required this.amountDue,
    required this.paymentState,
    required this.date,
    required this.meterId,
    required this.meterName,
    this.receiptUrl,
  });

  final String id;
  final double amountDue;
  final String paymentState;
  final DateTime date;
  final String meterId;
  final String meterName;
  final String? receiptUrl;

  bool get isPaid => paymentState == 'paye';

  factory TenantInvoice.fromJson(Map<String, dynamic> json) => TenantInvoice(
        id: json['id'] as String,
        amountDue: asDouble(json['montant_du']),
        paymentState: json['statut'] as String,
        date: DateTime.parse(json['date_releve'] as String),
        meterId: json['sous_compteur_id'] as String,
        meterName: json['nom_identifiant'] as String,
        receiptUrl: (json['recu_pdf_url'] ?? json['reçu_pdf_url']) as String?,
      );
}

class TenantDashboard {
  const TenantDashboard(
      {required this.meters,
      required this.invoices,
      required this.pendingAmount});

  final List<Submeter> meters;
  final List<TenantInvoice> invoices;
  final double pendingAmount;

  factory TenantDashboard.fromJson(Map<String, dynamic> json) =>
      TenantDashboard(
        meters: (json['compteurs'] as List<dynamic>)
            .map((item) => Submeter.fromJson(item as Map<String, dynamic>))
            .toList(),
        invoices: (json['factures'] as List<dynamic>)
            .map((item) => TenantInvoice.fromJson(item as Map<String, dynamic>))
            .toList(),
        pendingAmount: asDouble(json['montantEnAttente']),
      );
}

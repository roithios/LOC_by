import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/api_client.dart';
import '../../core/formatters.dart';
import '../../shared/widgets/common_widgets.dart';
import 'ceet_repository.dart';
import 'models.dart';

class ReadingEntryPage extends ConsumerStatefulWidget {
  const ReadingEntryPage({super.key, required this.meterId});

  final String meterId;

  @override
  ConsumerState<ReadingEntryPage> createState() => _ReadingEntryPageState();
}

class _ReadingEntryPageState extends ConsumerState<ReadingEntryPage> {
  final _formKey = GlobalKey<FormState>();
  final _indexController = TextEditingController();
  File? _photo;
  bool _submitting = false;

  @override
  void dispose() {
    _indexController.dispose();
    super.dispose();
  }

  Future<void> _capture() async {
    final image = await ImagePicker().pickImage(
        source: ImageSource.camera, imageQuality: 82, maxWidth: 1600);
    if (image != null && mounted) setState(() => _photo = File(image.path));
  }

  Future<void> _submit(Submeter meter) async {
    if (!_formKey.currentState!.validate()) return;
    final newIndex = double.parse(_indexController.text.replaceAll(',', '.'));
    if (meter.lastIndex != null && newIndex <= meter.lastIndex!) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content:
              Text('Le nouvel index doit être supérieur au dernier index.')));
      return;
    }
    setState(() => _submitting = true);
    try {
      await ref
          .read(ceetRepositoryProvider)
          .submitReading(meterId: meter.id, newIndex: newIndex, photo: _photo);
      ref.invalidate(meterProvider(meter.id));
      ref.invalidate(meterHistoryProvider(meter.id));
      ref.invalidate(submetersProvider(meter.concessionId));
      ref.invalidate(ownerDashboardProvider);
      if (!mounted) {
        return;
      }
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Relevé enregistré et facture créée.')));
      Navigator.of(context).pop();
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(readableApiError(error))));
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final meter = ref.watch(meterProvider(widget.meterId));
    return Scaffold(
      appBar: AppBar(title: const Text('Nouveau relevé')),
      body: meter.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, __) => ErrorPanel(
            message: 'Le compteur ne peut pas être chargé.',
            onRetry: () => ref.invalidate(meterProvider(widget.meterId))),
        data: (data) {
          final newIndex =
              double.tryParse(_indexController.text.replaceAll(',', '.'));
          final consumption = data.lastIndex != null &&
                  newIndex != null &&
                  newIndex > data.lastIndex!
              ? newIndex - data.lastIndex!
              : 0.0;
          final amount = consumption * data.unitPrice;
          return SafeArea(
            top: false,
            child: ListView(
              padding: const EdgeInsets.all(18),
              children: [
                Card(
                  color: Theme.of(context).colorScheme.primaryContainer,
                  child: Padding(
                    padding: const EdgeInsets.all(18),
                    child: Row(children: [
                      Icon(Icons.electric_meter_rounded,
                          color: Theme.of(context).colorScheme.primary,
                          size: 35),
                      const SizedBox(width: 13),
                      Expanded(
                          child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                            Text(data.name,
                                style: const TextStyle(
                                    fontWeight: FontWeight.w800, fontSize: 17)),
                            Text('${data.concessionName} · ${data.number}'),
                          ])),
                    ]),
                  ),
                ),
                const SizedBox(height: 18),
                Text('Dernier index enregistré',
                    style: Theme.of(context).textTheme.labelLarge),
                const SizedBox(height: 7),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 18, vertical: 17),
                  decoration: BoxDecoration(
                      color:
                          Theme.of(context).colorScheme.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(16)),
                  child: Text(
                    data.lastIndex == null
                        ? 'Aucun — relevé initial'
                        : '${data.lastIndex!.toStringAsFixed(3)} kWh',
                    style: Theme.of(context)
                        .textTheme
                        .titleLarge
                        ?.copyWith(fontWeight: FontWeight.w800),
                  ),
                ),
                if (data.lastIndex == null) ...[
                  const SizedBox(height: 8),
                  Text(
                      'Le premier relevé initialise le compteur et ne génère pas de montant.',
                      style: Theme.of(context).textTheme.bodySmall),
                ],
                const SizedBox(height: 22),
                Form(
                  key: _formKey,
                  child: TextFormField(
                    controller: _indexController,
                    autofocus: true,
                    keyboardType:
                        const TextInputType.numberWithOptions(decimal: true),
                    inputFormatters: [
                      FilteringTextInputFormatter.allow(
                          RegExp(r'^\d*[\.,]?\d{0,3}'))
                    ],
                    onChanged: (_) => setState(() {}),
                    decoration: const InputDecoration(
                        labelText: 'Nouvel index',
                        suffixText: 'kWh',
                        prefixIcon: Icon(Icons.speed_rounded)),
                    validator: (value) {
                      final parsed =
                          double.tryParse((value ?? '').replaceAll(',', '.'));
                      if (parsed == null) return 'Saisissez un index valide.';
                      if (data.lastIndex != null && parsed <= data.lastIndex!) {
                        return 'La valeur doit être supérieure à l’ancien index.';
                      }
                      return null;
                    },
                  ),
                ),
                const SizedBox(height: 18),
                SizedBox(
                  height: 150,
                  child: Row(children: [
                    Expanded(
                        child: MetricCard(
                            label: 'Consommation',
                            value: kwh(consumption),
                            icon: Icons.bolt_rounded,
                            color: const Color(0xFF5B5CE2))),
                    const SizedBox(width: 10),
                    Expanded(
                        child: MetricCard(
                            label: 'Montant estimé',
                            value: money(amount),
                            icon: Icons.payments_outlined)),
                  ]),
                ),
                const SizedBox(height: 21),
                OutlinedButton.icon(
                  onPressed: _submitting ? null : _capture,
                  icon: const Icon(Icons.photo_camera_outlined),
                  label: Text(_photo == null
                      ? 'Photographier le compteur'
                      : 'Photo capturée — modifier'),
                ),
                if (_photo != null) ...[
                  const SizedBox(height: 12),
                  ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: Image.file(_photo!,
                          height: 160,
                          width: double.infinity,
                          fit: BoxFit.cover)),
                ],
                const SizedBox(height: 24),
                FilledButton.icon(
                  onPressed: _submitting ? null : () => _submit(data),
                  icon: _submitting
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                              strokeWidth: 2, color: Colors.white))
                      : const Icon(Icons.check_circle_outline),
                  label: Text(
                      _submitting ? 'Enregistrement…' : 'Valider le relevé'),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

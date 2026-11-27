import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:gal/gal.dart';

import '../services/photo_processor.dart';

class PhotoEditorScreen extends StatefulWidget {
  const PhotoEditorScreen({
    super.key,
    required this.sourceBytes,
    required this.fileName,
  });

  final Uint8List sourceBytes;
  final String fileName;

  @override
  State<PhotoEditorScreen> createState() => _PhotoEditorScreenState();
}

class _PhotoEditorScreenState extends State<PhotoEditorScreen> {
  static const _accent = Color(0xFF9A88FF);

  _PhotoEditSettings _settings = const _PhotoEditSettings();
  final List<_PhotoEditSettings> _undoStack = <_PhotoEditSettings>[];

  Uint8List? _previewBytes;
  Timer? _previewDebounce;
  int _previewRequest = 0;
  bool _isRendering = false;
  bool _isSaving = false;
  String? _previewError;

  @override
  void initState() {
    super.initState();
    _previewBytes = widget.sourceBytes;
    WidgetsBinding.instance.addPostFrameCallback((_) => _schedulePreview());
  }

  @override
  void dispose() {
    _previewDebounce?.cancel();
    _previewRequest++;
    super.dispose();
  }

  double? get _cropAspectRatio => _aspectForPreset(_settings.cropPreset);

  void _pushUndoSnapshot() {
    if (_undoStack.length >= 30) _undoStack.removeAt(0);
    _undoStack.add(_settings);
  }

  void _applyDiscreteChange(_PhotoEditSettings next) {
    _pushUndoSnapshot();
    setState(() => _settings = next);
    _schedulePreview();
  }

  void _undo() {
    if (_undoStack.isEmpty) return;
    setState(() => _settings = _undoStack.removeLast());
    _schedulePreview();
  }

  void _schedulePreview() {
    _previewDebounce?.cancel();
    _previewDebounce = Timer(const Duration(milliseconds: 180), _renderPreview);
  }

  Future<void> _renderPreview() async {
    final request = ++_previewRequest;
    final settings = _settings;
    setState(() {
      _isRendering = true;
      _previewError = null;
    });

    try {
      final bytes = await processPhotoBytes(
        sourceBytes: widget.sourceBytes,
        brightness: settings.brightness,
        contrast: settings.contrast,
        saturation: settings.saturation,
        rotationDegrees: settings.rotationDegrees,
        flipHorizontal: settings.flipHorizontal,
        cropAspectRatio: _aspectForPreset(settings.cropPreset),
        maxDimension: 1600,
      );

      if (!mounted || request != _previewRequest) return;
      setState(() {
        _previewBytes = bytes;
        _isRendering = false;
      });
    } catch (_) {
      if (!mounted || request != _previewRequest) return;
      setState(() {
        _isRendering = false;
        _previewError = 'Preview could not be updated. Try another photo.';
      });
    }
  }

  double? _aspectForPreset(String preset) {
    switch (preset) {
      case '1:1':
        return 1;
      case '4:5':
        return 4 / 5;
      case '16:9':
        return 16 / 9;
      default:
        return null;
    }
  }

  Future<void> _saveToGallery() async {
    if (_isSaving) return;
    setState(() => _isSaving = true);

    try {
      final exportBytes = await processPhotoBytes(
        sourceBytes: widget.sourceBytes,
        brightness: _settings.brightness,
        contrast: _settings.contrast,
        saturation: _settings.saturation,
        rotationDegrees: _settings.rotationDegrees,
        flipHorizontal: _settings.flipHorizontal,
        cropAspectRatio: _cropAspectRatio,
      );

      await Gal.putImageBytes(
        exportBytes,
        name: 'ai_editor_${DateTime.now().millisecondsSinceEpoch}',
      );

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Edited photo saved to your gallery.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Could not save photo. Check gallery permission and storage.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  void _resetEdits() => _applyDiscreteChange(const _PhotoEditSettings());

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 4,
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Photo Studio', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
            Text('Manual editing • No AI credits', style: TextStyle(fontSize: 10, color: Color(0xFF9AA4B7))),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Undo last edit',
            onPressed: _undoStack.isEmpty ? null : _undo,
            icon: const Icon(Icons.undo_rounded),
          ),
          TextButton(onPressed: _resetEdits, child: const Text('Reset')),
          const SizedBox(width: 6),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
              children: [
                _buildPreview(),
                const SizedBox(height: 20),
                _buildTransformTools(),
                const SizedBox(height: 22),
                _buildAdjustments(),
                const SizedBox(height: 14),
                Text(
                  'Your original photo is kept unchanged. Export creates a separate edited copy.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.48),
                    fontSize: 11,
                    height: 1.45,
                  ),
                ),
              ],
            ),
          ),
          SafeArea(
            top: false,
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
              decoration: BoxDecoration(
                color: const Color(0xFF101522),
                border: Border(
                  top: BorderSide(color: Colors.white.withValues(alpha: 0.07)),
                ),
              ),
              child: FilledButton.icon(
                onPressed: _isSaving ? null : _saveToGallery,
                icon: _isSaving
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.download_rounded),
                label: Text(_isSaving ? 'Saving photo…' : 'Save edited photo'),
                style: FilledButton.styleFrom(
                  backgroundColor: _accent,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(15),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPreview() {
    return Container(
      height: 350,
      decoration: BoxDecoration(
        color: const Color(0xFF05070C),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: Colors.white.withValues(alpha: 0.07)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (_previewBytes != null)
            Image.memory(
              _previewBytes!,
              fit: BoxFit.contain,
              gaplessPlayback: true,
              errorBuilder: (_, __, ___) => const Center(
                child: Text('Photo preview unavailable'),
              ),
            )
          else
            const Center(child: Icon(Icons.image_not_supported_outlined)),
          if (_isRendering)
            Positioned(
              top: 12,
              right: 12,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                decoration: BoxDecoration(
                  color: Colors.black.withValues(alpha: 0.72),
                  borderRadius: BorderRadius.circular(30),
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(width: 12, height: 12, child: CircularProgressIndicator(strokeWidth: 2)),
                    SizedBox(width: 7),
                    Text('Updating preview', style: TextStyle(fontSize: 10)),
                  ],
                ),
              ),
            ),
          if (_previewError != null)
            Positioned(
              left: 12,
              right: 12,
              bottom: 12,
              child: Text(
                _previewError!,
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.orangeAccent, fontSize: 11),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildTransformTools() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _SectionTitle(title: 'Transform', subtitle: 'Rotate, flip and center-crop your photo'),
        const SizedBox(height: 12),
        Wrap(
          spacing: 9,
          runSpacing: 9,
          children: [
            _ToolButton(
              icon: Icons.rotate_left_rounded,
              label: 'Rotate left',
              onTap: () => _applyDiscreteChange(
                _settings.copyWith(rotationDegrees: _settings.rotationDegrees - 90),
              ),
            ),
            _ToolButton(
              icon: Icons.rotate_right_rounded,
              label: 'Rotate right',
              onTap: () => _applyDiscreteChange(
                _settings.copyWith(rotationDegrees: _settings.rotationDegrees + 90),
              ),
            ),
            _ToolButton(
              icon: Icons.flip_rounded,
              label: 'Flip',
              onTap: () => _applyDiscreteChange(
                _settings.copyWith(flipHorizontal: !_settings.flipHorizontal),
              ),
            ),
            PopupMenuButton<String>(
              tooltip: 'Choose center crop ratio',
              initialValue: _settings.cropPreset,
              onSelected: (value) => _applyDiscreteChange(
                _settings.copyWith(cropPreset: value),
              ),
              itemBuilder: (context) => const [
                PopupMenuItem(value: 'Original', child: Text('Original ratio')),
                PopupMenuItem(value: '1:1', child: Text('Square · 1:1')),
                PopupMenuItem(value: '4:5', child: Text('Portrait · 4:5')),
                PopupMenuItem(value: '16:9', child: Text('Landscape · 16:9')),
              ],
              child: _ToolButtonFace(
                icon: Icons.crop_rounded,
                label: 'Crop ${_settings.cropPreset}',
              ),
            ),
          ],
        ),
        if (_settings.cropPreset != 'Original')
          Padding(
            padding: const EdgeInsets.only(top: 9),
            child: Text(
              'Center crop is applied when you save. You can undo or choose Original.',
              style: TextStyle(color: Colors.white.withValues(alpha: 0.46), fontSize: 11),
            ),
          ),
      ],
    );
  }

  Widget _buildAdjustments() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _SectionTitle(title: 'Adjustments', subtitle: 'Changes are previewed from the untouched original'),
        const SizedBox(height: 8),
        _AdjustmentSlider(
          title: 'Brightness',
          value: _settings.brightness,
          min: 0.5,
          max: 1.5,
          divisions: 100,
          onChangeStart: (_) => setState(_pushUndoSnapshot),
          onChanged: (value) {
            setState(() => _settings = _settings.copyWith(brightness: value));
            _schedulePreview();
          },
        ),
        _AdjustmentSlider(
          title: 'Contrast',
          value: _settings.contrast,
          min: 0.5,
          max: 1.5,
          divisions: 100,
          onChangeStart: (_) => setState(_pushUndoSnapshot),
          onChanged: (value) {
            setState(() => _settings = _settings.copyWith(contrast: value));
            _schedulePreview();
          },
        ),
        _AdjustmentSlider(
          title: 'Saturation',
          value: _settings.saturation,
          min: 0,
          max: 2,
          divisions: 100,
          onChangeStart: (_) => setState(_pushUndoSnapshot),
          onChanged: (value) {
            setState(() => _settings = _settings.copyWith(saturation: value));
            _schedulePreview();
          },
        ),
      ],
    );
  }
}

class _PhotoEditSettings {
  const _PhotoEditSettings({
    this.brightness = 1,
    this.contrast = 1,
    this.saturation = 1,
    this.rotationDegrees = 0,
    this.flipHorizontal = false,
    this.cropPreset = 'Original',
  });

  final double brightness;
  final double contrast;
  final double saturation;
  final int rotationDegrees;
  final bool flipHorizontal;
  final String cropPreset;

  _PhotoEditSettings copyWith({
    double? brightness,
    double? contrast,
    double? saturation,
    int? rotationDegrees,
    bool? flipHorizontal,
    String? cropPreset,
  }) {
    return _PhotoEditSettings(
      brightness: brightness ?? this.brightness,
      contrast: contrast ?? this.contrast,
      saturation: saturation ?? this.saturation,
      rotationDegrees: rotationDegrees ?? this.rotationDegrees,
      flipHorizontal: flipHorizontal ?? this.flipHorizontal,
      cropPreset: cropPreset ?? this.cropPreset,
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({required this.title, required this.subtitle});
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
        const SizedBox(height: 4),
        Text(subtitle, style: TextStyle(color: Colors.white.withValues(alpha: 0.48), fontSize: 11)),
      ],
    );
  }
}

class _ToolButton extends StatelessWidget {
  const _ToolButton({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: _ToolButtonFace(icon: icon, label: label),
    );
  }
}

class _ToolButtonFace extends StatelessWidget {
  const _ToolButtonFace({required this.icon, required this.label});
  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
      decoration: BoxDecoration(
        color: const Color(0xFF171D2A),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white.withValues(alpha: 0.07)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: const Color(0xFFB7A9FF), size: 17),
          const SizedBox(width: 7),
          Text(label, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }
}

class _AdjustmentSlider extends StatelessWidget {
  const _AdjustmentSlider({
    required this.title,
    required this.value,
    required this.min,
    required this.max,
    required this.divisions,
    required this.onChangeStart,
    required this.onChanged,
  });

  final String title;
  final double value;
  final double min;
  final double max;
  final int divisions;
  final ValueChanged<double> onChangeStart;
  final ValueChanged<double> onChanged;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(child: Text(title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600))),
              Text(value.toStringAsFixed(2), style: const TextStyle(color: Color(0xFFB7A9FF), fontSize: 11)),
            ],
          ),
          Slider(
            value: value.clamp(min, max).toDouble(),
            min: min,
            max: max,
            divisions: divisions,
            onChangeStart: onChangeStart,
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }
}

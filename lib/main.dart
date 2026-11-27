import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import 'screens/photo_editor_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const AiEditorStudioApp());
}

class AiEditorStudioApp extends StatelessWidget {
  const AiEditorStudioApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AI Editor Studio',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF090D16),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF8B7CFF),
          brightness: Brightness.dark,
          surface: const Color(0xFF151C2B),
        ),
        fontFamily: 'Roboto',
      ),
      home: const StudioHomePage(),
    );
  }
}

class StudioHomePage extends StatefulWidget {
  const StudioHomePage({super.key});

  @override
  State<StudioHomePage> createState() => _StudioHomePageState();
}

class _StudioHomePageState extends State<StudioHomePage> {
  static const _accent = Color(0xFF9A88FF);
  final ImagePicker _imagePicker = ImagePicker();
  bool _isPicking = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _recoverLostPickerData());
  }

  Future<void> _recoverLostPickerData() async {
    try {
      final response = await _imagePicker.retrieveLostData();
      if (response.isEmpty) return;

      final files = response.files;
      if (files != null && files.isNotEmpty) {
        await _openPickedFile(files.first);
      } else if (response.exception != null && mounted) {
        _showMessage('The photo selection could not be restored. Please try again.');
      }
    } catch (_) {
      // The picker channel may be unavailable in widget tests or unsupported
      // environments. A normal gallery selection can still be started later.
    }
  }

  Future<void> _pickPhoto(ImageSource source) async {
    if (_isPicking) return;
    setState(() => _isPicking = true);

    try {
      final pickedFile = await _imagePicker.pickImage(
        source: source,
        requestFullMetadata: false,
      );
      if (pickedFile != null) {
        await _openPickedFile(pickedFile);
      }
    } catch (_) {
      if (mounted) {
        _showMessage(
          source == ImageSource.camera
              ? 'Camera could not be opened. Check your camera app and try again.'
              : 'Photo could not be opened. Please try another image.',
        );
      }
    } finally {
      if (mounted) setState(() => _isPicking = false);
    }
  }

  Future<void> _openPickedFile(XFile file) async {
    try {
      final Uint8List bytes = await file.readAsBytes();
      if (!mounted) return;

      await Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => PhotoEditorScreen(
            sourceBytes: bytes,
            fileName: file.name,
          ),
        ),
      );
    } catch (_) {
      if (mounted) {
        _showMessage('This photo could not be read. Please choose another file.');
      }
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(22, 20, 22, 30),
          children: [
            Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(14),
                    gradient: const LinearGradient(
                      colors: [Color(0xFF9B8CFF), Color(0xFF5B9DFF)],
                    ),
                  ),
                  child: const Icon(Icons.auto_awesome_rounded, color: Colors.white),
                ),
                const SizedBox(width: 12),
                const Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'AI EDITOR STUDIO',
                        style: TextStyle(
                          fontSize: 12,
                          letterSpacing: 1.7,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      SizedBox(height: 3),
                      Text(
                        'Your creative workspace',
                        style: TextStyle(color: Color(0xFF929BAD), fontSize: 12),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => _showMessage('More settings will be added later.'),
                  icon: const Icon(Icons.settings_outlined),
                  tooltip: 'Settings',
                ),
              ],
            ),
            const SizedBox(height: 36),
            const Text(
              'Make every detail\nyour own.',
              style: TextStyle(
                fontSize: 35,
                height: 1.12,
                fontWeight: FontWeight.w800,
                letterSpacing: -1.1,
              ),
            ),
            const SizedBox(height: 12),
            const Text(
              'Edit your own photos with hands-on tools. Use AI only when you choose.',
              style: TextStyle(
                color: Color(0xFF9AA4B7),
                height: 1.5,
                fontSize: 14,
              ),
            ),
            const SizedBox(height: 26),
            _buildPhotoCard(),
            const SizedBox(height: 14),
            _buildVideoCard(),
            const SizedBox(height: 30),
            const Text(
              'YOUR EDITING WORKSPACE',
              style: TextStyle(
                fontSize: 11,
                letterSpacing: 1.4,
                color: Color(0xFF929BAD),
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 17),
            const _PrincipleTile(
              icon: Icons.layers_outlined,
              title: 'Keep your original safe',
              detail: 'Edits are exported as a separate copy.',
            ),
            const _PrincipleTile(
              icon: Icons.tune_rounded,
              title: 'Full control over manual edits',
              detail: 'Rotate, crop, flip and adjust image colors.',
            ),
            const _PrincipleTile(
              icon: Icons.offline_bolt_outlined,
              title: 'Manual tools use no AI credits',
              detail: 'Photo processing runs locally on your device.',
            ),
            const SizedBox(height: 24),
            Center(
              child: Text(
                'PHOTO EDITOR FOUNDATION  •  0.2.0',
                style: TextStyle(
                  color: Colors.white.withValues(alpha: 0.32),
                  fontSize: 10,
                  letterSpacing: 1.2,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPhotoCard() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: const LinearGradient(
          colors: [Color(0xFF25213F), Color(0xFF171A27), Color(0xFF151821)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        border: Border.all(color: _accent.withValues(alpha: 0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: _accent.withValues(alpha: 0.18),
              borderRadius: BorderRadius.circular(15),
            ),
            child: const Icon(
              Icons.add_photo_alternate_rounded,
              color: Color(0xFFB9ADFF),
              size: 25,
            ),
          ),
          const SizedBox(height: 18),
          const Text(
            'Start a photo edit',
            style: TextStyle(fontSize: 21, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 7),
          Text(
            'Choose an image from your phone and open the editing workspace.',
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.62),
              height: 1.45,
              fontSize: 13,
            ),
          ),
          const SizedBox(height: 20),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: _isPicking ? null : () => _pickPhoto(ImageSource.gallery),
              icon: _isPicking
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.photo_library_outlined),
              label: Text(_isPicking ? 'Opening photos…' : 'Choose from gallery'),
              style: FilledButton.styleFrom(
                backgroundColor: _accent,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 15),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
          ),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: _isPicking ? null : () => _pickPhoto(ImageSource.camera),
              icon: const Icon(Icons.camera_alt_outlined),
              label: const Text('Take a photo'),
              style: OutlinedButton.styleFrom(
                foregroundColor: const Color(0xFFE3DFFF),
                side: BorderSide(color: Colors.white.withValues(alpha: 0.16)),
                padding: const EdgeInsets.symmetric(vertical: 13),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
          ),
          const SizedBox(height: 10),
          Center(
            child: Text(
              'Supports common JPG, PNG and WebP images',
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.4),
                fontSize: 10,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVideoCard() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF151C2B),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.white.withValues(alpha: 0.06)),
      ),
      child: const Row(
        children: [
          Icon(Icons.video_library_outlined, color: Color(0xFF9D91FF), size: 23),
          SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Video editor', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                SizedBox(height: 3),
                Text('Timeline editing is planned for a later milestone.', style: TextStyle(color: Color(0xFF929BAD), fontSize: 11)),
              ],
            ),
          ),
          Text('NEXT', style: TextStyle(color: Color(0xFF9D91FF), fontSize: 9, letterSpacing: 1.1, fontWeight: FontWeight.w800)),
        ],
      ),
    );
  }
}

class _PrincipleTile extends StatelessWidget {
  const _PrincipleTile({
    required this.icon,
    required this.title,
    required this.detail,
  });

  final IconData icon;
  final String title;
  final String detail;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 17),
      child: Row(
        children: [
          Icon(icon, color: const Color(0xFF9D91FF), size: 21),
          const SizedBox(width: 13),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                const SizedBox(height: 3),
                Text(detail, style: const TextStyle(color: Color(0xFF929BAD), fontSize: 12)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

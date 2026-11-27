import 'package:flutter/material.dart';

void main() => runApp(const AiEditorStudioApp());

class AiEditorStudioApp extends StatelessWidget {
  const AiEditorStudioApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'AI Editor Studio',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(useMaterial3: true, brightness: Brightness.dark,
          scaffoldBackgroundColor: const Color(0xFF090D16),
          colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF8B7CFF), brightness: Brightness.dark),
          fontFamily: 'Roboto'),
        home: const StudioHomePage());
}

class StudioHomePage extends StatelessWidget {
  const StudioHomePage({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(body: SafeArea(child: ListView(
    padding: const EdgeInsets.fromLTRB(22, 20, 22, 30), children: [
      Row(children: [
        Container(width: 44, height: 44, decoration: BoxDecoration(borderRadius: BorderRadius.circular(14), gradient: const LinearGradient(colors: [Color(0xFF9B8CFF), Color(0xFF5B9DFF)])), child: const Icon(Icons.auto_awesome_rounded, color: Colors.white)),
        const SizedBox(width: 12),
        const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('AI EDITOR STUDIO', style: TextStyle(fontSize: 12, letterSpacing: 1.7, fontWeight: FontWeight.w800)), SizedBox(height: 3), Text('Your creative workspace', style: TextStyle(color: Color(0xFF929BAD), fontSize: 12))])),
        IconButton(onPressed: () {}, icon: const Icon(Icons.settings_outlined), tooltip: 'Settings')]),
      const SizedBox(height: 36),
      const Text('Make every detail\nyour own.', style: TextStyle(fontSize: 35, height: 1.12, fontWeight: FontWeight.w800, letterSpacing: -1.1)),
      const SizedBox(height: 12),
      const Text('Edit your photos and videos with professional tools and precise AI assistance.', style: TextStyle(color: Color(0xFF9AA4B7), height: 1.5, fontSize: 14)),
      const SizedBox(height: 26),
      _ActionTile(icon: Icons.add_photo_alternate_outlined, title: 'New photo edit', subtitle: 'Import an image from your device', onTap: () => _comingSoon(context)),
      const SizedBox(height: 12),
      _ActionTile(icon: Icons.video_library_outlined, title: 'New video project', subtitle: 'Start with a clip from your gallery', onTap: () => _comingSoon(context)),
      const SizedBox(height: 32),
      const Text('BUILT AROUND YOUR CONTROL', style: TextStyle(fontSize: 11, letterSpacing: 1.4, color: Color(0xFF929BAD), fontWeight: FontWeight.w700)),
      const SizedBox(height: 18),
      const _Principle(icon: Icons.layers_outlined, title: 'Non-destructive editing', detail: 'Keep your original media untouched.'),
      const _Principle(icon: Icons.center_focus_strong_outlined, title: 'Change only what you choose', detail: 'Selective AI edits are the core focus.'),
      const _Principle(icon: Icons.offline_bolt_outlined, title: 'Manual tools stay free', detail: 'AI credits are reserved for AI processing.'),
      const SizedBox(height: 24),
      const Center(child: Text('EARLY FOUNDATION BUILD  •  0.1.0', style: TextStyle(color: Color(0xFF626D80), fontSize: 10, letterSpacing: 1.1)))
    ]))));
  static void _comingSoon(BuildContext context) => ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Media import is planned for the next development stage.')));
}

class _ActionTile extends StatelessWidget {
  const _ActionTile({required this.icon, required this.title, required this.subtitle, required this.onTap});
  final IconData icon; final String title; final String subtitle; final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Material(color: const Color(0xFF151C2B), borderRadius: BorderRadius.circular(20), child: InkWell(onTap: onTap, borderRadius: BorderRadius.circular(20), child: Padding(padding: const EdgeInsets.all(18), child: Row(children: [
    Container(width: 48, height: 48, decoration: BoxDecoration(color: const Color(0xFF8B7CFF).withValues(alpha: 0.14), borderRadius: BorderRadius.circular(15)), child: Icon(icon, color: const Color(0xFFB6AAFF))),
    const SizedBox(width: 14), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)), const SizedBox(height: 4), Text(subtitle, style: const TextStyle(color: Color(0xFF929BAD), fontSize: 12))])),
    const Icon(Icons.arrow_forward_rounded, color: Color(0xFF929BAD), size: 19)]))));
}

class _Principle extends StatelessWidget {
  const _Principle({required this.icon, required this.title, required this.detail});
  final IconData icon; final String title; final String detail;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.only(bottom: 17), child: Row(children: [
    Icon(icon, color: const Color(0xFF9D91FF), size: 21), const SizedBox(width: 13), Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)), const SizedBox(height: 3), Text(detail, style: const TextStyle(color: Color(0xFF929BAD), fontSize: 12))]))]));
}

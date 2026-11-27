import 'package:flutter/material.dart';

void main() {
  runApp(const AiEditorStudioApp());
}

class AiEditorStudioApp extends StatelessWidget {
  const AiEditorStudioApp({super.key});

  @override
  Widget build(BuildContext context) {
    const background = Color(0xFF0B0D12);
    return MaterialApp(
      title: 'AI Editor Studio',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: background,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF8B7CFF),
          brightness: Brightness.dark,
          surface: const Color(0xFF151821),
        ),
        useMaterial3: true,
        fontFamily: 'Roboto',
      ),
      home: const StudioHomePage(),
    );
  }
}

class StudioHomePage extends StatelessWidget {
  const StudioHomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: CustomScrollView(
          slivers: [
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(22, 22, 22, 30),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  const _TopBar(),
                  const SizedBox(height: 34),
                  const Text(
                    'Your creative\nstudio.',
                    style: TextStyle(
                      fontSize: 38,
                      height: 1.08,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -1.4,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Edit with precision. Let AI change only what you ask.',
                    style: TextStyle(
                      fontSize: 15,
                      height: 1.5,
                      color: Colors.white.withValues(alpha: 0.62),
                    ),
                  ),
                  const SizedBox(height: 28),
                  const _StartProjectCard(),
                  const SizedBox(height: 30),
                  const _SectionHeading(
                    title: 'Built around your workflow',
                    subtitle: 'Your media stays yours. You stay in control.',
                  ),
                  const SizedBox(height: 16),
                  const _FeatureTile(
                    icon: Icons.layers_rounded,
                    title: 'Layer-based editing',
                    detail: 'Keep original media untouched and edits adjustable.',
                  ),
                  const SizedBox(height: 10),
                  const _FeatureTile(
                    icon: Icons.auto_awesome_rounded,
                    title: 'Instruction-led AI',
                    detail: 'Describe one change. Protect everything else.',
                    accent: Color(0xFFB49BFF),
                  ),
                  const SizedBox(height: 10),
                  const _FeatureTile(
                    icon: Icons.history_rounded,
                    title: 'Undo & versions',
                    detail: 'Review changes and return to an earlier version.',
                  ),
                  const SizedBox(height: 30),
                  const _SectionHeading(
                    title: 'Coming into the editor',
                    subtitle: 'The first build focuses on the editing foundation.',
                  ),
                  const SizedBox(height: 14),
                  const _ToolChips(),
                  const SizedBox(height: 28),
                  Center(
                    child: Text(
                      'AI EDITOR STUDIO  •  EARLY DEVELOPMENT',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.32),
                        fontSize: 10,
                        letterSpacing: 1.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TopBar extends StatelessWidget {
  const _TopBar();

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            gradient: const LinearGradient(
              colors: [Color(0xFF9D8BFF), Color(0xFF5B49D8)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          child: const Icon(Icons.movie_creation_rounded, color: Colors.white),
        ),
        const SizedBox(width: 12),
        const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'AI EDITOR',
              style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 1.1),
            ),
            Text(
              'STUDIO',
              style: TextStyle(
                color: Color(0xFF9D8BFF),
                fontSize: 10,
                letterSpacing: 2.2,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const Spacer(),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
          decoration: BoxDecoration(
            color: const Color(0xFF191C27),
            borderRadius: BorderRadius.circular(30),
            border: Border.all(color: Colors.white.withValues(alpha: 0.08)),
          ),
          child: const Row(
            children: [
              Icon(Icons.bolt_rounded, size: 15, color: Color(0xFFB49BFF)),
              SizedBox(width: 5),
              Text('AI credits', style: TextStyle(fontSize: 11)),
            ],
          ),
        ),
      ],
    );
  }
}

class _StartProjectCard extends StatelessWidget {
  const _StartProjectCard();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: const LinearGradient(
          colors: [Color(0xFF25213F), Color(0xFF171A27), Color(0xFF151821)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        border: Border.all(color: const Color(0xFF8B7CFF).withValues(alpha: 0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: BoxDecoration(
              color: const Color(0xFF8B7CFF).withValues(alpha: 0.18),
              borderRadius: BorderRadius.circular(15),
            ),
            child: const Icon(Icons.add_photo_alternate_rounded,
                color: Color(0xFFB9ADFF), size: 24),
          ),
          const SizedBox(height: 18),
          const Text(
            'Start a new project',
            style: TextStyle(fontSize: 21, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 7),
          Text(
            'Bring a photo or video into your studio and make it your own.',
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
              onPressed: () => _showComingSoon(context),
              icon: const Icon(Icons.add_rounded),
              label: const Text('Import media'),
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF8B7CFF),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 15),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
          ),
          const SizedBox(height: 9),
          Center(
            child: Text(
              'Photo & video support is being built',
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.38),
                fontSize: 11,
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showComingSoon(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Media import is coming in the next development step.'),
      ),
    );
  }
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({required this.title, required this.subtitle});

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title,
            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
        const SizedBox(height: 5),
        Text(
          subtitle,
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.5),
            fontSize: 12,
          ),
        ),
      ],
    );
  }
}

class _FeatureTile extends StatelessWidget {
  const _FeatureTile({
    required this.icon,
    required this.title,
    required this.detail,
    this.accent = const Color(0xFF8B7CFF),
  });

  final IconData icon;
  final String title;
  final String detail;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: const Color(0xFF151821),
        borderRadius: BorderRadius.circular(17),
        border: Border.all(color: Colors.white.withValues(alpha: 0.055)),
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.13),
              borderRadius: BorderRadius.circular(13),
            ),
            child: Icon(icon, color: accent, size: 21),
          ),
          const SizedBox(width: 13),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title,
                    style: const TextStyle(
                        fontWeight: FontWeight.w700, fontSize: 13)),
                const SizedBox(height: 4),
                Text(
                  detail,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.5),
                    fontSize: 11,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
          Icon(Icons.chevron_right_rounded,
              color: Colors.white.withValues(alpha: 0.28)),
        ],
      ),
    );
  }
}

class _ToolChips extends StatelessWidget {
  const _ToolChips();

  @override
  Widget build(BuildContext context) {
    const tools = [
      ('Trim & split', Icons.content_cut_rounded),
      ('Crop & rotate', Icons.crop_rotate_rounded),
      ('Text & layers', Icons.layers_rounded),
      ('Audio', Icons.graphic_eq_rounded),
      ('AI background', Icons.auto_awesome_rounded),
      ('Object removal', Icons.auto_fix_high_rounded),
    ];
    return Wrap(
      spacing: 8,
      runSpacing: 9,
      children: tools.map((tool) {
        return Container(
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 9),
          decoration: BoxDecoration(
            color: const Color(0xFF171A23),
            borderRadius: BorderRadius.circular(30),
            border: Border.all(color: Colors.white.withValues(alpha: 0.07)),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(tool.$2, size: 14, color: const Color(0xFFB49BFF)),
              const SizedBox(width: 6),
              Text(tool.$1, style: const TextStyle(fontSize: 11)),
            ],
          ),
        );
      }).toList(),
    );
  }
}

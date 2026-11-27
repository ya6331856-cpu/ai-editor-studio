import 'package:flutter_test/flutter_test.dart';
import 'package:ai_editor_studio/main.dart';

void main() {
  testWidgets('studio home renders its main sections', (tester) async {
    await tester.pumpWidget(const AiEditorStudioApp());

    expect(find.text('Your creative\nstudio.'), findsOneWidget);
    expect(find.text('Start a new project'), findsOneWidget);
    expect(find.text('Import media'), findsOneWidget);
  });
}

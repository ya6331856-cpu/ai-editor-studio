import 'package:flutter_test/flutter_test.dart';
import 'package:ai_editor_studio/main.dart';

void main() {
  testWidgets('home exposes photo import and the next video milestone',
      (tester) async {
    await tester.pumpWidget(const AiEditorStudioApp());

    expect(find.text('Your creative workspace'), findsOneWidget);
    expect(find.text('Start a photo edit'), findsOneWidget);
    expect(find.text('Choose from gallery'), findsOneWidget);
    expect(find.text('Video editor'), findsOneWidget);
  });
}

import 'package:flutter_test/flutter_test.dart';
import 'package:ai_editor_studio/main.dart';

void main() {
  testWidgets('studio home displays the main editing entry points',
      (tester) async {
    await tester.pumpWidget(const AiEditorStudioApp());

    expect(find.text('Your creative workspace'), findsOneWidget);
    expect(find.text('New photo edit'), findsOneWidget);
    expect(find.text('New video project'), findsOneWidget);
  });
}

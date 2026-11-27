import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:image/image.dart' as img;
import 'package:ai_editor_studio/services/photo_processor.dart';

void main() {
  test('center crop creates the requested square aspect ratio', () {
    final source = img.Image(width: 8, height: 4, numChannels: 3);
    source.setPixelRgb(0, 0, 255, 0, 0);
    final sourceBytes = Uint8List.fromList(img.encodePng(source));

    final result = processPhotoBytesSync(
      sourceBytes: sourceBytes,
      cropAspectRatio: 1,
    );
    final decoded = img.decodeImage(result);

    expect(decoded, isNotNull);
    expect(decoded!.width, decoded.height);
  });

  test('rotation swaps portrait and landscape dimensions', () {
    final source = img.Image(width: 8, height: 4, numChannels: 3);
    final sourceBytes = Uint8List.fromList(img.encodePng(source));

    final result = processPhotoBytesSync(
      sourceBytes: sourceBytes,
      rotationDegrees: 90,
    );
    final decoded = img.decodeImage(result);

    expect(decoded, isNotNull);
    expect(decoded!.width, 4);
    expect(decoded.height, 8);
  });

  test('unsupported image bytes return a clear format error', () {
    expect(
      () => processPhotoBytesSync(
        sourceBytes: Uint8List.fromList([1, 2, 3, 4]),
      ),
      throwsA(isA<FormatException>()),
    );
  });
}

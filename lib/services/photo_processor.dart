import 'dart:math' as math;
import 'dart:typed_data';

import 'package:flutter/foundation.dart';
import 'package:image/image.dart' as img;

/// Runs image processing away from the UI isolate so large photos do not
/// freeze the editor while a preview or export is being prepared.
Future<Uint8List> processPhotoBytes({
  required Uint8List sourceBytes,
  double brightness = 1,
  double contrast = 1,
  double saturation = 1,
  int rotationDegrees = 0,
  bool flipHorizontal = false,
  double? cropAspectRatio,
  int? maxDimension,
}) {
  return compute<Map<String, Object>, Uint8List>(_processPhotoPayload, {
    'sourceBytes': sourceBytes,
    'brightness': brightness,
    'contrast': contrast,
    'saturation': saturation,
    'rotationDegrees': rotationDegrees,
    'flipHorizontal': flipHorizontal,
    'cropAspectRatio': cropAspectRatio ?? 0.0,
    'maxDimension': maxDimension ?? 0,
  });
}

/// Synchronous implementation exposed for deterministic unit tests.
Uint8List processPhotoBytesSync({
  required Uint8List sourceBytes,
  double brightness = 1,
  double contrast = 1,
  double saturation = 1,
  int rotationDegrees = 0,
  bool flipHorizontal = false,
  double? cropAspectRatio,
  int? maxDimension,
}) {
  final decoded = img.decodeImage(sourceBytes);
  if (decoded == null) {
    throw const FormatException(
      'This image format could not be opened. Try a JPG, PNG or WebP photo.',
    );
  }

  var output = img.bakeOrientation(decoded);

  final normalizedRotation = rotationDegrees % 360;
  if (normalizedRotation != 0) {
    output = img.copyRotate(output, angle: normalizedRotation);
  }

  if (flipHorizontal) {
    output = img.copyFlip(
      output,
      direction: img.FlipDirection.horizontal,
    );
  }

  if (cropAspectRatio != null && cropAspectRatio > 0) {
    final currentRatio = output.width / output.height;
    if ((currentRatio - cropAspectRatio).abs() > 0.001) {
      if (currentRatio > cropAspectRatio) {
        final cropWidth = math.max(
          1,
          (output.height * cropAspectRatio).round(),
        ).toInt();
        output = img.copyCrop(
          output,
          x: (output.width - cropWidth) ~/ 2,
          y: 0,
          width: cropWidth,
          height: output.height,
        );
      } else {
        final cropHeight = math.max(
          1,
          (output.width / cropAspectRatio).round(),
        ).toInt();
        output = img.copyCrop(
          output,
          x: 0,
          y: (output.height - cropHeight) ~/ 2,
          width: output.width,
          height: cropHeight,
        );
      }
    }
  }

  if (brightness != 1 || contrast != 1 || saturation != 1) {
    output = img.adjustColor(
      output,
      brightness: brightness,
      contrast: contrast,
      saturation: saturation,
    );
  }

  if (maxDimension != null && maxDimension > 0) {
    final longestSide = math.max(output.width, output.height);
    if (longestSide > maxDimension) {
      if (output.width >= output.height) {
        output = img.copyResize(output, width: maxDimension);
      } else {
        output = img.copyResize(output, height: maxDimension);
      }
    }
  }

  // Preserve transparency when present. Opaque photos are exported as JPEG
  // to keep file sizes practical on mobile devices.
  if (output.hasAlpha) {
    return Uint8List.fromList(img.encodePng(output));
  }
  return Uint8List.fromList(img.encodeJpg(output, quality: 94));
}

Uint8List _processPhotoPayload(Map<String, Object> payload) {
  final sourceBytes = payload['sourceBytes'] as Uint8List;
  final cropValue = payload['cropAspectRatio'] as double;
  final maxValue = payload['maxDimension'] as int;

  return processPhotoBytesSync(
    sourceBytes: sourceBytes,
    brightness: payload['brightness'] as double,
    contrast: payload['contrast'] as double,
    saturation: payload['saturation'] as double,
    rotationDegrees: payload['rotationDegrees'] as int,
    flipHorizontal: payload['flipHorizontal'] as bool,
    cropAspectRatio: cropValue > 0 ? cropValue : null,
    maxDimension: maxValue > 0 ? maxValue : null,
  );
}

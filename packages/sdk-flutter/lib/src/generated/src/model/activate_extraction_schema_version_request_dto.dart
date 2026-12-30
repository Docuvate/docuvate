//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'activate_extraction_schema_version_request_dto.g.dart';

/// ActivateExtractionSchemaVersionRequestDto
///
/// Properties:
/// * [version] 
@BuiltValue()
abstract class ActivateExtractionSchemaVersionRequestDto implements Built<ActivateExtractionSchemaVersionRequestDto, ActivateExtractionSchemaVersionRequestDtoBuilder> {
  @BuiltValueField(wireName: r'version')
  num get version;

  ActivateExtractionSchemaVersionRequestDto._();

  factory ActivateExtractionSchemaVersionRequestDto([void updates(ActivateExtractionSchemaVersionRequestDtoBuilder b)]) = _$ActivateExtractionSchemaVersionRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(ActivateExtractionSchemaVersionRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<ActivateExtractionSchemaVersionRequestDto> get serializer => _$ActivateExtractionSchemaVersionRequestDtoSerializer();
}

class _$ActivateExtractionSchemaVersionRequestDtoSerializer implements PrimitiveSerializer<ActivateExtractionSchemaVersionRequestDto> {
  @override
  final Iterable<Type> types = const [ActivateExtractionSchemaVersionRequestDto, _$ActivateExtractionSchemaVersionRequestDto];

  @override
  final String wireName = r'ActivateExtractionSchemaVersionRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    ActivateExtractionSchemaVersionRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'version';
    yield serializers.serialize(
      object.version,
      specifiedType: const FullType(num),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    ActivateExtractionSchemaVersionRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required ActivateExtractionSchemaVersionRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'version':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.version = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  ActivateExtractionSchemaVersionRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = ActivateExtractionSchemaVersionRequestDtoBuilder();
    final serializedList = (serialized as Iterable<Object?>).toList();
    final unhandled = <Object?>[];
    _deserializeProperties(
      serializers,
      serialized,
      specifiedType: specifiedType,
      serializedList: serializedList,
      unhandled: unhandled,
      result: result,
    );
    return result.build();
  }
}


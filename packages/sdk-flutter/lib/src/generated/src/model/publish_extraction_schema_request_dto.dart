//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'publish_extraction_schema_request_dto.g.dart';

/// PublishExtractionSchemaRequestDto
///
/// Properties:
/// * [note] 
@BuiltValue()
abstract class PublishExtractionSchemaRequestDto implements Built<PublishExtractionSchemaRequestDto, PublishExtractionSchemaRequestDtoBuilder> {
  @BuiltValueField(wireName: r'note')
  String? get note;

  PublishExtractionSchemaRequestDto._();

  factory PublishExtractionSchemaRequestDto([void updates(PublishExtractionSchemaRequestDtoBuilder b)]) = _$PublishExtractionSchemaRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(PublishExtractionSchemaRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<PublishExtractionSchemaRequestDto> get serializer => _$PublishExtractionSchemaRequestDtoSerializer();
}

class _$PublishExtractionSchemaRequestDtoSerializer implements PrimitiveSerializer<PublishExtractionSchemaRequestDto> {
  @override
  final Iterable<Type> types = const [PublishExtractionSchemaRequestDto, _$PublishExtractionSchemaRequestDto];

  @override
  final String wireName = r'PublishExtractionSchemaRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    PublishExtractionSchemaRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    if (object.note != null) {
      yield r'note';
      yield serializers.serialize(
        object.note,
        specifiedType: const FullType(String),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    PublishExtractionSchemaRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required PublishExtractionSchemaRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'note':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.note = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  PublishExtractionSchemaRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = PublishExtractionSchemaRequestDtoBuilder();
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


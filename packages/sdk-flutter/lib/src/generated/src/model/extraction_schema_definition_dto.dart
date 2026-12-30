//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:docuvate/src/generated/src/model/extraction_schema_field_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'extraction_schema_definition_dto.g.dart';

/// ExtractionSchemaDefinitionDto
///
/// Properties:
/// * [fields] 
/// * [labelIds] 
@BuiltValue()
abstract class ExtractionSchemaDefinitionDto implements Built<ExtractionSchemaDefinitionDto, ExtractionSchemaDefinitionDtoBuilder> {
  @BuiltValueField(wireName: r'fields')
  BuiltList<ExtractionSchemaFieldDto> get fields;

  @BuiltValueField(wireName: r'labelIds')
  BuiltList<String> get labelIds;

  ExtractionSchemaDefinitionDto._();

  factory ExtractionSchemaDefinitionDto([void updates(ExtractionSchemaDefinitionDtoBuilder b)]) = _$ExtractionSchemaDefinitionDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(ExtractionSchemaDefinitionDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<ExtractionSchemaDefinitionDto> get serializer => _$ExtractionSchemaDefinitionDtoSerializer();
}

class _$ExtractionSchemaDefinitionDtoSerializer implements PrimitiveSerializer<ExtractionSchemaDefinitionDto> {
  @override
  final Iterable<Type> types = const [ExtractionSchemaDefinitionDto, _$ExtractionSchemaDefinitionDto];

  @override
  final String wireName = r'ExtractionSchemaDefinitionDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    ExtractionSchemaDefinitionDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'fields';
    yield serializers.serialize(
      object.fields,
      specifiedType: const FullType(BuiltList, [FullType(ExtractionSchemaFieldDto)]),
    );
    yield r'labelIds';
    yield serializers.serialize(
      object.labelIds,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    ExtractionSchemaDefinitionDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required ExtractionSchemaDefinitionDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'fields':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(ExtractionSchemaFieldDto)]),
          ) as BuiltList<ExtractionSchemaFieldDto>;
          result.fields.replace(valueDes);
          break;
        case r'labelIds':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.labelIds.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  ExtractionSchemaDefinitionDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = ExtractionSchemaDefinitionDtoBuilder();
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


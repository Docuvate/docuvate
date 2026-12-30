//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'document_region_block_dto.g.dart';

/// DocumentRegionBlockDto
///
/// Properties:
/// * [blockType] 
/// * [headingLevel] 
@BuiltValue()
abstract class DocumentRegionBlockDto implements Built<DocumentRegionBlockDto, DocumentRegionBlockDtoBuilder> {
  @BuiltValueField(wireName: r'blockType')
  DocumentRegionBlockDtoBlockTypeEnum get blockType;
  // enum blockTypeEnum {  heading,  text,  image,  };

  @BuiltValueField(wireName: r'headingLevel')
  num get headingLevel;

  DocumentRegionBlockDto._();

  factory DocumentRegionBlockDto([void updates(DocumentRegionBlockDtoBuilder b)]) = _$DocumentRegionBlockDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(DocumentRegionBlockDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<DocumentRegionBlockDto> get serializer => _$DocumentRegionBlockDtoSerializer();
}

class _$DocumentRegionBlockDtoSerializer implements PrimitiveSerializer<DocumentRegionBlockDto> {
  @override
  final Iterable<Type> types = const [DocumentRegionBlockDto, _$DocumentRegionBlockDto];

  @override
  final String wireName = r'DocumentRegionBlockDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    DocumentRegionBlockDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'blockType';
    yield serializers.serialize(
      object.blockType,
      specifiedType: const FullType(DocumentRegionBlockDtoBlockTypeEnum),
    );
    yield r'headingLevel';
    yield serializers.serialize(
      object.headingLevel,
      specifiedType: const FullType(num),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    DocumentRegionBlockDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required DocumentRegionBlockDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'blockType':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(DocumentRegionBlockDtoBlockTypeEnum),
          ) as DocumentRegionBlockDtoBlockTypeEnum;
          result.blockType = valueDes;
          break;
        case r'headingLevel':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.headingLevel = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  DocumentRegionBlockDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = DocumentRegionBlockDtoBuilder();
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

class DocumentRegionBlockDtoBlockTypeEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'heading')
  static const DocumentRegionBlockDtoBlockTypeEnum heading = _$documentRegionBlockDtoBlockTypeEnum_heading;
  @BuiltValueEnumConst(wireName: r'text')
  static const DocumentRegionBlockDtoBlockTypeEnum text = _$documentRegionBlockDtoBlockTypeEnum_text;
  @BuiltValueEnumConst(wireName: r'image')
  static const DocumentRegionBlockDtoBlockTypeEnum image = _$documentRegionBlockDtoBlockTypeEnum_image;

  static Serializer<DocumentRegionBlockDtoBlockTypeEnum> get serializer => _$documentRegionBlockDtoBlockTypeEnumSerializer;

  const DocumentRegionBlockDtoBlockTypeEnum._(String name): super(name);

  static BuiltSet<DocumentRegionBlockDtoBlockTypeEnum> get values => _$documentRegionBlockDtoBlockTypeEnumValues;
  static DocumentRegionBlockDtoBlockTypeEnum valueOf(String name) => _$documentRegionBlockDtoBlockTypeEnumValueOf(name);
}


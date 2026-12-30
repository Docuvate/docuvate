//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'apply_block_correction_request_dto.g.dart';

/// ApplyBlockCorrectionRequestDto
///
/// Properties:
/// * [id] 
/// * [op] 
/// * [page] 
/// * [x0] 
/// * [y0] 
/// * [x1] 
/// * [y1] 
/// * [blockType] 
/// * [headingLevel] 
/// * [beforeRegionId] 
@BuiltValue()
abstract class ApplyBlockCorrectionRequestDto implements Built<ApplyBlockCorrectionRequestDto, ApplyBlockCorrectionRequestDtoBuilder> {
  @BuiltValueField(wireName: r'id')
  String get id;

  @BuiltValueField(wireName: r'op')
  ApplyBlockCorrectionRequestDtoOpEnum get op;
  // enum opEnum {  create,  reanchor,  remove,  dismiss,  };

  @BuiltValueField(wireName: r'page')
  num? get page;

  @BuiltValueField(wireName: r'x0')
  num? get x0;

  @BuiltValueField(wireName: r'y0')
  num? get y0;

  @BuiltValueField(wireName: r'x1')
  num? get x1;

  @BuiltValueField(wireName: r'y1')
  num? get y1;

  @BuiltValueField(wireName: r'blockType')
  ApplyBlockCorrectionRequestDtoBlockTypeEnum? get blockType;
  // enum blockTypeEnum {  heading,  text,  image,  table,  };

  @BuiltValueField(wireName: r'headingLevel')
  num? get headingLevel;

  @BuiltValueField(wireName: r'beforeRegionId')
  String? get beforeRegionId;

  ApplyBlockCorrectionRequestDto._();

  factory ApplyBlockCorrectionRequestDto([void updates(ApplyBlockCorrectionRequestDtoBuilder b)]) = _$ApplyBlockCorrectionRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(ApplyBlockCorrectionRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<ApplyBlockCorrectionRequestDto> get serializer => _$ApplyBlockCorrectionRequestDtoSerializer();
}

class _$ApplyBlockCorrectionRequestDtoSerializer implements PrimitiveSerializer<ApplyBlockCorrectionRequestDto> {
  @override
  final Iterable<Type> types = const [ApplyBlockCorrectionRequestDto, _$ApplyBlockCorrectionRequestDto];

  @override
  final String wireName = r'ApplyBlockCorrectionRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    ApplyBlockCorrectionRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'id';
    yield serializers.serialize(
      object.id,
      specifiedType: const FullType(String),
    );
    yield r'op';
    yield serializers.serialize(
      object.op,
      specifiedType: const FullType(ApplyBlockCorrectionRequestDtoOpEnum),
    );
    if (object.page != null) {
      yield r'page';
      yield serializers.serialize(
        object.page,
        specifiedType: const FullType(num),
      );
    }
    if (object.x0 != null) {
      yield r'x0';
      yield serializers.serialize(
        object.x0,
        specifiedType: const FullType(num),
      );
    }
    if (object.y0 != null) {
      yield r'y0';
      yield serializers.serialize(
        object.y0,
        specifiedType: const FullType(num),
      );
    }
    if (object.x1 != null) {
      yield r'x1';
      yield serializers.serialize(
        object.x1,
        specifiedType: const FullType(num),
      );
    }
    if (object.y1 != null) {
      yield r'y1';
      yield serializers.serialize(
        object.y1,
        specifiedType: const FullType(num),
      );
    }
    if (object.blockType != null) {
      yield r'blockType';
      yield serializers.serialize(
        object.blockType,
        specifiedType: const FullType(ApplyBlockCorrectionRequestDtoBlockTypeEnum),
      );
    }
    if (object.headingLevel != null) {
      yield r'headingLevel';
      yield serializers.serialize(
        object.headingLevel,
        specifiedType: const FullType(num),
      );
    }
    if (object.beforeRegionId != null) {
      yield r'beforeRegionId';
      yield serializers.serialize(
        object.beforeRegionId,
        specifiedType: const FullType(String),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    ApplyBlockCorrectionRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required ApplyBlockCorrectionRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'id':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.id = valueDes;
          break;
        case r'op':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(ApplyBlockCorrectionRequestDtoOpEnum),
          ) as ApplyBlockCorrectionRequestDtoOpEnum;
          result.op = valueDes;
          break;
        case r'page':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.page = valueDes;
          break;
        case r'x0':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.x0 = valueDes;
          break;
        case r'y0':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.y0 = valueDes;
          break;
        case r'x1':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.x1 = valueDes;
          break;
        case r'y1':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.y1 = valueDes;
          break;
        case r'blockType':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(ApplyBlockCorrectionRequestDtoBlockTypeEnum),
          ) as ApplyBlockCorrectionRequestDtoBlockTypeEnum;
          result.blockType = valueDes;
          break;
        case r'headingLevel':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.headingLevel = valueDes;
          break;
        case r'beforeRegionId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.beforeRegionId = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  ApplyBlockCorrectionRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = ApplyBlockCorrectionRequestDtoBuilder();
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

class ApplyBlockCorrectionRequestDtoOpEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'create')
  static const ApplyBlockCorrectionRequestDtoOpEnum create = _$applyBlockCorrectionRequestDtoOpEnum_create;
  @BuiltValueEnumConst(wireName: r'reanchor')
  static const ApplyBlockCorrectionRequestDtoOpEnum reanchor = _$applyBlockCorrectionRequestDtoOpEnum_reanchor;
  @BuiltValueEnumConst(wireName: r'remove')
  static const ApplyBlockCorrectionRequestDtoOpEnum remove = _$applyBlockCorrectionRequestDtoOpEnum_remove;
  @BuiltValueEnumConst(wireName: r'dismiss')
  static const ApplyBlockCorrectionRequestDtoOpEnum dismiss = _$applyBlockCorrectionRequestDtoOpEnum_dismiss;

  static Serializer<ApplyBlockCorrectionRequestDtoOpEnum> get serializer => _$applyBlockCorrectionRequestDtoOpEnumSerializer;

  const ApplyBlockCorrectionRequestDtoOpEnum._(String name): super(name);

  static BuiltSet<ApplyBlockCorrectionRequestDtoOpEnum> get values => _$applyBlockCorrectionRequestDtoOpEnumValues;
  static ApplyBlockCorrectionRequestDtoOpEnum valueOf(String name) => _$applyBlockCorrectionRequestDtoOpEnumValueOf(name);
}

class ApplyBlockCorrectionRequestDtoBlockTypeEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'heading')
  static const ApplyBlockCorrectionRequestDtoBlockTypeEnum heading = _$applyBlockCorrectionRequestDtoBlockTypeEnum_heading;
  @BuiltValueEnumConst(wireName: r'text')
  static const ApplyBlockCorrectionRequestDtoBlockTypeEnum text = _$applyBlockCorrectionRequestDtoBlockTypeEnum_text;
  @BuiltValueEnumConst(wireName: r'image')
  static const ApplyBlockCorrectionRequestDtoBlockTypeEnum image = _$applyBlockCorrectionRequestDtoBlockTypeEnum_image;
  @BuiltValueEnumConst(wireName: r'table')
  static const ApplyBlockCorrectionRequestDtoBlockTypeEnum table = _$applyBlockCorrectionRequestDtoBlockTypeEnum_table;

  static Serializer<ApplyBlockCorrectionRequestDtoBlockTypeEnum> get serializer => _$applyBlockCorrectionRequestDtoBlockTypeEnumSerializer;

  const ApplyBlockCorrectionRequestDtoBlockTypeEnum._(String name): super(name);

  static BuiltSet<ApplyBlockCorrectionRequestDtoBlockTypeEnum> get values => _$applyBlockCorrectionRequestDtoBlockTypeEnumValues;
  static ApplyBlockCorrectionRequestDtoBlockTypeEnum valueOf(String name) => _$applyBlockCorrectionRequestDtoBlockTypeEnumValueOf(name);
}


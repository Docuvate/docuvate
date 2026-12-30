//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:docuvate/src/generated/src/model/extraction_schema_definition_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'update_extraction_schema_request_dto.g.dart';

/// UpdateExtractionSchemaRequestDto
///
/// Properties:
/// * [name] 
/// * [description] 
/// * [icon] 
/// * [draft] 
/// * [catalogVersion] 
@BuiltValue()
abstract class UpdateExtractionSchemaRequestDto implements Built<UpdateExtractionSchemaRequestDto, UpdateExtractionSchemaRequestDtoBuilder> {
  @BuiltValueField(wireName: r'name')
  String? get name;

  @BuiltValueField(wireName: r'description')
  String? get description;

  @BuiltValueField(wireName: r'icon')
  UpdateExtractionSchemaRequestDtoIconEnum? get icon;
  // enum iconEnum {  receipt,  zap,  file-signature,  shield,  truck,  wallet,  wrench,  file-text,  landmark,  house,  gauge,  car,  heart-pulse,  package,  building-2,  hand-coins,  shopping-cart,  hammer,  calendar-clock,  briefcase,  flame,  receipt-euro,  };

  @BuiltValueField(wireName: r'draft')
  ExtractionSchemaDefinitionDto? get draft;

  @BuiltValueField(wireName: r'catalogVersion')
  num? get catalogVersion;

  UpdateExtractionSchemaRequestDto._();

  factory UpdateExtractionSchemaRequestDto([void updates(UpdateExtractionSchemaRequestDtoBuilder b)]) = _$UpdateExtractionSchemaRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(UpdateExtractionSchemaRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<UpdateExtractionSchemaRequestDto> get serializer => _$UpdateExtractionSchemaRequestDtoSerializer();
}

class _$UpdateExtractionSchemaRequestDtoSerializer implements PrimitiveSerializer<UpdateExtractionSchemaRequestDto> {
  @override
  final Iterable<Type> types = const [UpdateExtractionSchemaRequestDto, _$UpdateExtractionSchemaRequestDto];

  @override
  final String wireName = r'UpdateExtractionSchemaRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    UpdateExtractionSchemaRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    if (object.name != null) {
      yield r'name';
      yield serializers.serialize(
        object.name,
        specifiedType: const FullType(String),
      );
    }
    if (object.description != null) {
      yield r'description';
      yield serializers.serialize(
        object.description,
        specifiedType: const FullType(String),
      );
    }
    if (object.icon != null) {
      yield r'icon';
      yield serializers.serialize(
        object.icon,
        specifiedType: const FullType(UpdateExtractionSchemaRequestDtoIconEnum),
      );
    }
    if (object.draft != null) {
      yield r'draft';
      yield serializers.serialize(
        object.draft,
        specifiedType: const FullType(ExtractionSchemaDefinitionDto),
      );
    }
    if (object.catalogVersion != null) {
      yield r'catalogVersion';
      yield serializers.serialize(
        object.catalogVersion,
        specifiedType: const FullType(num),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    UpdateExtractionSchemaRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required UpdateExtractionSchemaRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'name':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.name = valueDes;
          break;
        case r'description':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.description = valueDes;
          break;
        case r'icon':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UpdateExtractionSchemaRequestDtoIconEnum),
          ) as UpdateExtractionSchemaRequestDtoIconEnum;
          result.icon = valueDes;
          break;
        case r'draft':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(ExtractionSchemaDefinitionDto),
          ) as ExtractionSchemaDefinitionDto;
          result.draft.replace(valueDes);
          break;
        case r'catalogVersion':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.catalogVersion = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  UpdateExtractionSchemaRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = UpdateExtractionSchemaRequestDtoBuilder();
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

class UpdateExtractionSchemaRequestDtoIconEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'receipt')
  static const UpdateExtractionSchemaRequestDtoIconEnum receipt = _$updateExtractionSchemaRequestDtoIconEnum_receipt;
  @BuiltValueEnumConst(wireName: r'zap')
  static const UpdateExtractionSchemaRequestDtoIconEnum zap = _$updateExtractionSchemaRequestDtoIconEnum_zap;
  @BuiltValueEnumConst(wireName: r'file-signature')
  static const UpdateExtractionSchemaRequestDtoIconEnum fileSignature = _$updateExtractionSchemaRequestDtoIconEnum_fileSignature;
  @BuiltValueEnumConst(wireName: r'shield')
  static const UpdateExtractionSchemaRequestDtoIconEnum shield = _$updateExtractionSchemaRequestDtoIconEnum_shield;
  @BuiltValueEnumConst(wireName: r'truck')
  static const UpdateExtractionSchemaRequestDtoIconEnum truck = _$updateExtractionSchemaRequestDtoIconEnum_truck;
  @BuiltValueEnumConst(wireName: r'wallet')
  static const UpdateExtractionSchemaRequestDtoIconEnum wallet = _$updateExtractionSchemaRequestDtoIconEnum_wallet;
  @BuiltValueEnumConst(wireName: r'wrench')
  static const UpdateExtractionSchemaRequestDtoIconEnum wrench = _$updateExtractionSchemaRequestDtoIconEnum_wrench;
  @BuiltValueEnumConst(wireName: r'file-text')
  static const UpdateExtractionSchemaRequestDtoIconEnum fileText = _$updateExtractionSchemaRequestDtoIconEnum_fileText;
  @BuiltValueEnumConst(wireName: r'landmark')
  static const UpdateExtractionSchemaRequestDtoIconEnum landmark = _$updateExtractionSchemaRequestDtoIconEnum_landmark;
  @BuiltValueEnumConst(wireName: r'house')
  static const UpdateExtractionSchemaRequestDtoIconEnum house = _$updateExtractionSchemaRequestDtoIconEnum_house;
  @BuiltValueEnumConst(wireName: r'gauge')
  static const UpdateExtractionSchemaRequestDtoIconEnum gauge = _$updateExtractionSchemaRequestDtoIconEnum_gauge;
  @BuiltValueEnumConst(wireName: r'car')
  static const UpdateExtractionSchemaRequestDtoIconEnum car = _$updateExtractionSchemaRequestDtoIconEnum_car;
  @BuiltValueEnumConst(wireName: r'heart-pulse')
  static const UpdateExtractionSchemaRequestDtoIconEnum heartPulse = _$updateExtractionSchemaRequestDtoIconEnum_heartPulse;
  @BuiltValueEnumConst(wireName: r'package')
  static const UpdateExtractionSchemaRequestDtoIconEnum package = _$updateExtractionSchemaRequestDtoIconEnum_package;
  @BuiltValueEnumConst(wireName: r'building-2')
  static const UpdateExtractionSchemaRequestDtoIconEnum building2 = _$updateExtractionSchemaRequestDtoIconEnum_building2;
  @BuiltValueEnumConst(wireName: r'hand-coins')
  static const UpdateExtractionSchemaRequestDtoIconEnum handCoins = _$updateExtractionSchemaRequestDtoIconEnum_handCoins;
  @BuiltValueEnumConst(wireName: r'shopping-cart')
  static const UpdateExtractionSchemaRequestDtoIconEnum shoppingCart = _$updateExtractionSchemaRequestDtoIconEnum_shoppingCart;
  @BuiltValueEnumConst(wireName: r'hammer')
  static const UpdateExtractionSchemaRequestDtoIconEnum hammer = _$updateExtractionSchemaRequestDtoIconEnum_hammer;
  @BuiltValueEnumConst(wireName: r'calendar-clock')
  static const UpdateExtractionSchemaRequestDtoIconEnum calendarClock = _$updateExtractionSchemaRequestDtoIconEnum_calendarClock;
  @BuiltValueEnumConst(wireName: r'briefcase')
  static const UpdateExtractionSchemaRequestDtoIconEnum briefcase = _$updateExtractionSchemaRequestDtoIconEnum_briefcase;
  @BuiltValueEnumConst(wireName: r'flame')
  static const UpdateExtractionSchemaRequestDtoIconEnum flame = _$updateExtractionSchemaRequestDtoIconEnum_flame;
  @BuiltValueEnumConst(wireName: r'receipt-euro')
  static const UpdateExtractionSchemaRequestDtoIconEnum receiptEuro = _$updateExtractionSchemaRequestDtoIconEnum_receiptEuro;

  static Serializer<UpdateExtractionSchemaRequestDtoIconEnum> get serializer => _$updateExtractionSchemaRequestDtoIconEnumSerializer;

  const UpdateExtractionSchemaRequestDtoIconEnum._(String name): super(name);

  static BuiltSet<UpdateExtractionSchemaRequestDtoIconEnum> get values => _$updateExtractionSchemaRequestDtoIconEnumValues;
  static UpdateExtractionSchemaRequestDtoIconEnum valueOf(String name) => _$updateExtractionSchemaRequestDtoIconEnumValueOf(name);
}


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:docuvate/src/generated/src/model/schema_catalog_origin_dto.dart';
import 'package:built_collection/built_collection.dart';
import 'package:docuvate/src/generated/src/model/extraction_schema_definition_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'create_extraction_schema_request_dto.g.dart';

/// CreateExtractionSchemaRequestDto
///
/// Properties:
/// * [name] 
/// * [description] 
/// * [icon] 
/// * [draft] 
/// * [catalog] 
@BuiltValue()
abstract class CreateExtractionSchemaRequestDto implements Built<CreateExtractionSchemaRequestDto, CreateExtractionSchemaRequestDtoBuilder> {
  @BuiltValueField(wireName: r'name')
  String get name;

  @BuiltValueField(wireName: r'description')
  String? get description;

  @BuiltValueField(wireName: r'icon')
  CreateExtractionSchemaRequestDtoIconEnum? get icon;
  // enum iconEnum {  receipt,  zap,  file-signature,  shield,  truck,  wallet,  wrench,  file-text,  landmark,  house,  gauge,  car,  heart-pulse,  package,  building-2,  hand-coins,  shopping-cart,  hammer,  calendar-clock,  briefcase,  flame,  receipt-euro,  };

  @BuiltValueField(wireName: r'draft')
  ExtractionSchemaDefinitionDto? get draft;

  @BuiltValueField(wireName: r'catalog')
  SchemaCatalogOriginDto? get catalog;

  CreateExtractionSchemaRequestDto._();

  factory CreateExtractionSchemaRequestDto([void updates(CreateExtractionSchemaRequestDtoBuilder b)]) = _$CreateExtractionSchemaRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(CreateExtractionSchemaRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<CreateExtractionSchemaRequestDto> get serializer => _$CreateExtractionSchemaRequestDtoSerializer();
}

class _$CreateExtractionSchemaRequestDtoSerializer implements PrimitiveSerializer<CreateExtractionSchemaRequestDto> {
  @override
  final Iterable<Type> types = const [CreateExtractionSchemaRequestDto, _$CreateExtractionSchemaRequestDto];

  @override
  final String wireName = r'CreateExtractionSchemaRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    CreateExtractionSchemaRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'name';
    yield serializers.serialize(
      object.name,
      specifiedType: const FullType(String),
    );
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
        specifiedType: const FullType(CreateExtractionSchemaRequestDtoIconEnum),
      );
    }
    if (object.draft != null) {
      yield r'draft';
      yield serializers.serialize(
        object.draft,
        specifiedType: const FullType(ExtractionSchemaDefinitionDto),
      );
    }
    if (object.catalog != null) {
      yield r'catalog';
      yield serializers.serialize(
        object.catalog,
        specifiedType: const FullType(SchemaCatalogOriginDto),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    CreateExtractionSchemaRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required CreateExtractionSchemaRequestDtoBuilder result,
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
            specifiedType: const FullType(CreateExtractionSchemaRequestDtoIconEnum),
          ) as CreateExtractionSchemaRequestDtoIconEnum;
          result.icon = valueDes;
          break;
        case r'draft':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(ExtractionSchemaDefinitionDto),
          ) as ExtractionSchemaDefinitionDto;
          result.draft.replace(valueDes);
          break;
        case r'catalog':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(SchemaCatalogOriginDto),
          ) as SchemaCatalogOriginDto;
          result.catalog.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  CreateExtractionSchemaRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = CreateExtractionSchemaRequestDtoBuilder();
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

class CreateExtractionSchemaRequestDtoIconEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'receipt')
  static const CreateExtractionSchemaRequestDtoIconEnum receipt = _$createExtractionSchemaRequestDtoIconEnum_receipt;
  @BuiltValueEnumConst(wireName: r'zap')
  static const CreateExtractionSchemaRequestDtoIconEnum zap = _$createExtractionSchemaRequestDtoIconEnum_zap;
  @BuiltValueEnumConst(wireName: r'file-signature')
  static const CreateExtractionSchemaRequestDtoIconEnum fileSignature = _$createExtractionSchemaRequestDtoIconEnum_fileSignature;
  @BuiltValueEnumConst(wireName: r'shield')
  static const CreateExtractionSchemaRequestDtoIconEnum shield = _$createExtractionSchemaRequestDtoIconEnum_shield;
  @BuiltValueEnumConst(wireName: r'truck')
  static const CreateExtractionSchemaRequestDtoIconEnum truck = _$createExtractionSchemaRequestDtoIconEnum_truck;
  @BuiltValueEnumConst(wireName: r'wallet')
  static const CreateExtractionSchemaRequestDtoIconEnum wallet = _$createExtractionSchemaRequestDtoIconEnum_wallet;
  @BuiltValueEnumConst(wireName: r'wrench')
  static const CreateExtractionSchemaRequestDtoIconEnum wrench = _$createExtractionSchemaRequestDtoIconEnum_wrench;
  @BuiltValueEnumConst(wireName: r'file-text')
  static const CreateExtractionSchemaRequestDtoIconEnum fileText = _$createExtractionSchemaRequestDtoIconEnum_fileText;
  @BuiltValueEnumConst(wireName: r'landmark')
  static const CreateExtractionSchemaRequestDtoIconEnum landmark = _$createExtractionSchemaRequestDtoIconEnum_landmark;
  @BuiltValueEnumConst(wireName: r'house')
  static const CreateExtractionSchemaRequestDtoIconEnum house = _$createExtractionSchemaRequestDtoIconEnum_house;
  @BuiltValueEnumConst(wireName: r'gauge')
  static const CreateExtractionSchemaRequestDtoIconEnum gauge = _$createExtractionSchemaRequestDtoIconEnum_gauge;
  @BuiltValueEnumConst(wireName: r'car')
  static const CreateExtractionSchemaRequestDtoIconEnum car = _$createExtractionSchemaRequestDtoIconEnum_car;
  @BuiltValueEnumConst(wireName: r'heart-pulse')
  static const CreateExtractionSchemaRequestDtoIconEnum heartPulse = _$createExtractionSchemaRequestDtoIconEnum_heartPulse;
  @BuiltValueEnumConst(wireName: r'package')
  static const CreateExtractionSchemaRequestDtoIconEnum package = _$createExtractionSchemaRequestDtoIconEnum_package;
  @BuiltValueEnumConst(wireName: r'building-2')
  static const CreateExtractionSchemaRequestDtoIconEnum building2 = _$createExtractionSchemaRequestDtoIconEnum_building2;
  @BuiltValueEnumConst(wireName: r'hand-coins')
  static const CreateExtractionSchemaRequestDtoIconEnum handCoins = _$createExtractionSchemaRequestDtoIconEnum_handCoins;
  @BuiltValueEnumConst(wireName: r'shopping-cart')
  static const CreateExtractionSchemaRequestDtoIconEnum shoppingCart = _$createExtractionSchemaRequestDtoIconEnum_shoppingCart;
  @BuiltValueEnumConst(wireName: r'hammer')
  static const CreateExtractionSchemaRequestDtoIconEnum hammer = _$createExtractionSchemaRequestDtoIconEnum_hammer;
  @BuiltValueEnumConst(wireName: r'calendar-clock')
  static const CreateExtractionSchemaRequestDtoIconEnum calendarClock = _$createExtractionSchemaRequestDtoIconEnum_calendarClock;
  @BuiltValueEnumConst(wireName: r'briefcase')
  static const CreateExtractionSchemaRequestDtoIconEnum briefcase = _$createExtractionSchemaRequestDtoIconEnum_briefcase;
  @BuiltValueEnumConst(wireName: r'flame')
  static const CreateExtractionSchemaRequestDtoIconEnum flame = _$createExtractionSchemaRequestDtoIconEnum_flame;
  @BuiltValueEnumConst(wireName: r'receipt-euro')
  static const CreateExtractionSchemaRequestDtoIconEnum receiptEuro = _$createExtractionSchemaRequestDtoIconEnum_receiptEuro;

  static Serializer<CreateExtractionSchemaRequestDtoIconEnum> get serializer => _$createExtractionSchemaRequestDtoIconEnumSerializer;

  const CreateExtractionSchemaRequestDtoIconEnum._(String name): super(name);

  static BuiltSet<CreateExtractionSchemaRequestDtoIconEnum> get values => _$createExtractionSchemaRequestDtoIconEnumValues;
  static CreateExtractionSchemaRequestDtoIconEnum valueOf(String name) => _$createExtractionSchemaRequestDtoIconEnumValueOf(name);
}


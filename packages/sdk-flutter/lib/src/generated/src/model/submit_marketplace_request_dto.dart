//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'submit_marketplace_request_dto.g.dart';

/// SubmitMarketplaceRequestDto
///
/// Properties:
/// * [kind] 
/// * [schemaId] 
/// * [labelIds] 
/// * [name] 
/// * [description] 
/// * [icon] 
/// * [category] 
/// * [tags] 
/// * [authorName] 
/// * [note] 
/// * [replacesEntryId] 
@BuiltValue()
abstract class SubmitMarketplaceRequestDto implements Built<SubmitMarketplaceRequestDto, SubmitMarketplaceRequestDtoBuilder> {
  @BuiltValueField(wireName: r'kind')
  SubmitMarketplaceRequestDtoKindEnum get kind;
  // enum kindEnum {  schema,  labels,  };

  @BuiltValueField(wireName: r'schemaId')
  String? get schemaId;

  @BuiltValueField(wireName: r'labelIds')
  BuiltList<String>? get labelIds;

  @BuiltValueField(wireName: r'name')
  String? get name;

  @BuiltValueField(wireName: r'description')
  String? get description;

  @BuiltValueField(wireName: r'icon')
  SubmitMarketplaceRequestDtoIconEnum? get icon;
  // enum iconEnum {  receipt,  zap,  file-signature,  shield,  truck,  wallet,  wrench,  file-text,  landmark,  house,  gauge,  car,  heart-pulse,  package,  building-2,  hand-coins,  shopping-cart,  hammer,  calendar-clock,  briefcase,  flame,  receipt-euro,  };

  @BuiltValueField(wireName: r'category')
  String get category;

  @BuiltValueField(wireName: r'tags')
  BuiltList<String>? get tags;

  @BuiltValueField(wireName: r'authorName')
  String? get authorName;

  @BuiltValueField(wireName: r'note')
  String? get note;

  @BuiltValueField(wireName: r'replacesEntryId')
  String? get replacesEntryId;

  SubmitMarketplaceRequestDto._();

  factory SubmitMarketplaceRequestDto([void updates(SubmitMarketplaceRequestDtoBuilder b)]) = _$SubmitMarketplaceRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SubmitMarketplaceRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SubmitMarketplaceRequestDto> get serializer => _$SubmitMarketplaceRequestDtoSerializer();
}

class _$SubmitMarketplaceRequestDtoSerializer implements PrimitiveSerializer<SubmitMarketplaceRequestDto> {
  @override
  final Iterable<Type> types = const [SubmitMarketplaceRequestDto, _$SubmitMarketplaceRequestDto];

  @override
  final String wireName = r'SubmitMarketplaceRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SubmitMarketplaceRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'kind';
    yield serializers.serialize(
      object.kind,
      specifiedType: const FullType(SubmitMarketplaceRequestDtoKindEnum),
    );
    if (object.schemaId != null) {
      yield r'schemaId';
      yield serializers.serialize(
        object.schemaId,
        specifiedType: const FullType(String),
      );
    }
    if (object.labelIds != null) {
      yield r'labelIds';
      yield serializers.serialize(
        object.labelIds,
        specifiedType: const FullType(BuiltList, [FullType(String)]),
      );
    }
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
        specifiedType: const FullType(SubmitMarketplaceRequestDtoIconEnum),
      );
    }
    yield r'category';
    yield serializers.serialize(
      object.category,
      specifiedType: const FullType(String),
    );
    if (object.tags != null) {
      yield r'tags';
      yield serializers.serialize(
        object.tags,
        specifiedType: const FullType(BuiltList, [FullType(String)]),
      );
    }
    if (object.authorName != null) {
      yield r'authorName';
      yield serializers.serialize(
        object.authorName,
        specifiedType: const FullType(String),
      );
    }
    if (object.note != null) {
      yield r'note';
      yield serializers.serialize(
        object.note,
        specifiedType: const FullType(String),
      );
    }
    if (object.replacesEntryId != null) {
      yield r'replacesEntryId';
      yield serializers.serialize(
        object.replacesEntryId,
        specifiedType: const FullType(String),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    SubmitMarketplaceRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SubmitMarketplaceRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'kind':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(SubmitMarketplaceRequestDtoKindEnum),
          ) as SubmitMarketplaceRequestDtoKindEnum;
          result.kind = valueDes;
          break;
        case r'schemaId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.schemaId = valueDes;
          break;
        case r'labelIds':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.labelIds.replace(valueDes);
          break;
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
            specifiedType: const FullType(SubmitMarketplaceRequestDtoIconEnum),
          ) as SubmitMarketplaceRequestDtoIconEnum;
          result.icon = valueDes;
          break;
        case r'category':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.category = valueDes;
          break;
        case r'tags':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.tags.replace(valueDes);
          break;
        case r'authorName':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.authorName = valueDes;
          break;
        case r'note':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.note = valueDes;
          break;
        case r'replacesEntryId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.replacesEntryId = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SubmitMarketplaceRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SubmitMarketplaceRequestDtoBuilder();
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

class SubmitMarketplaceRequestDtoKindEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'schema')
  static const SubmitMarketplaceRequestDtoKindEnum schema = _$submitMarketplaceRequestDtoKindEnum_schema;
  @BuiltValueEnumConst(wireName: r'labels')
  static const SubmitMarketplaceRequestDtoKindEnum labels = _$submitMarketplaceRequestDtoKindEnum_labels;

  static Serializer<SubmitMarketplaceRequestDtoKindEnum> get serializer => _$submitMarketplaceRequestDtoKindEnumSerializer;

  const SubmitMarketplaceRequestDtoKindEnum._(String name): super(name);

  static BuiltSet<SubmitMarketplaceRequestDtoKindEnum> get values => _$submitMarketplaceRequestDtoKindEnumValues;
  static SubmitMarketplaceRequestDtoKindEnum valueOf(String name) => _$submitMarketplaceRequestDtoKindEnumValueOf(name);
}

class SubmitMarketplaceRequestDtoIconEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'receipt')
  static const SubmitMarketplaceRequestDtoIconEnum receipt = _$submitMarketplaceRequestDtoIconEnum_receipt;
  @BuiltValueEnumConst(wireName: r'zap')
  static const SubmitMarketplaceRequestDtoIconEnum zap = _$submitMarketplaceRequestDtoIconEnum_zap;
  @BuiltValueEnumConst(wireName: r'file-signature')
  static const SubmitMarketplaceRequestDtoIconEnum fileSignature = _$submitMarketplaceRequestDtoIconEnum_fileSignature;
  @BuiltValueEnumConst(wireName: r'shield')
  static const SubmitMarketplaceRequestDtoIconEnum shield = _$submitMarketplaceRequestDtoIconEnum_shield;
  @BuiltValueEnumConst(wireName: r'truck')
  static const SubmitMarketplaceRequestDtoIconEnum truck = _$submitMarketplaceRequestDtoIconEnum_truck;
  @BuiltValueEnumConst(wireName: r'wallet')
  static const SubmitMarketplaceRequestDtoIconEnum wallet = _$submitMarketplaceRequestDtoIconEnum_wallet;
  @BuiltValueEnumConst(wireName: r'wrench')
  static const SubmitMarketplaceRequestDtoIconEnum wrench = _$submitMarketplaceRequestDtoIconEnum_wrench;
  @BuiltValueEnumConst(wireName: r'file-text')
  static const SubmitMarketplaceRequestDtoIconEnum fileText = _$submitMarketplaceRequestDtoIconEnum_fileText;
  @BuiltValueEnumConst(wireName: r'landmark')
  static const SubmitMarketplaceRequestDtoIconEnum landmark = _$submitMarketplaceRequestDtoIconEnum_landmark;
  @BuiltValueEnumConst(wireName: r'house')
  static const SubmitMarketplaceRequestDtoIconEnum house = _$submitMarketplaceRequestDtoIconEnum_house;
  @BuiltValueEnumConst(wireName: r'gauge')
  static const SubmitMarketplaceRequestDtoIconEnum gauge = _$submitMarketplaceRequestDtoIconEnum_gauge;
  @BuiltValueEnumConst(wireName: r'car')
  static const SubmitMarketplaceRequestDtoIconEnum car = _$submitMarketplaceRequestDtoIconEnum_car;
  @BuiltValueEnumConst(wireName: r'heart-pulse')
  static const SubmitMarketplaceRequestDtoIconEnum heartPulse = _$submitMarketplaceRequestDtoIconEnum_heartPulse;
  @BuiltValueEnumConst(wireName: r'package')
  static const SubmitMarketplaceRequestDtoIconEnum package = _$submitMarketplaceRequestDtoIconEnum_package;
  @BuiltValueEnumConst(wireName: r'building-2')
  static const SubmitMarketplaceRequestDtoIconEnum building2 = _$submitMarketplaceRequestDtoIconEnum_building2;
  @BuiltValueEnumConst(wireName: r'hand-coins')
  static const SubmitMarketplaceRequestDtoIconEnum handCoins = _$submitMarketplaceRequestDtoIconEnum_handCoins;
  @BuiltValueEnumConst(wireName: r'shopping-cart')
  static const SubmitMarketplaceRequestDtoIconEnum shoppingCart = _$submitMarketplaceRequestDtoIconEnum_shoppingCart;
  @BuiltValueEnumConst(wireName: r'hammer')
  static const SubmitMarketplaceRequestDtoIconEnum hammer = _$submitMarketplaceRequestDtoIconEnum_hammer;
  @BuiltValueEnumConst(wireName: r'calendar-clock')
  static const SubmitMarketplaceRequestDtoIconEnum calendarClock = _$submitMarketplaceRequestDtoIconEnum_calendarClock;
  @BuiltValueEnumConst(wireName: r'briefcase')
  static const SubmitMarketplaceRequestDtoIconEnum briefcase = _$submitMarketplaceRequestDtoIconEnum_briefcase;
  @BuiltValueEnumConst(wireName: r'flame')
  static const SubmitMarketplaceRequestDtoIconEnum flame = _$submitMarketplaceRequestDtoIconEnum_flame;
  @BuiltValueEnumConst(wireName: r'receipt-euro')
  static const SubmitMarketplaceRequestDtoIconEnum receiptEuro = _$submitMarketplaceRequestDtoIconEnum_receiptEuro;

  static Serializer<SubmitMarketplaceRequestDtoIconEnum> get serializer => _$submitMarketplaceRequestDtoIconEnumSerializer;

  const SubmitMarketplaceRequestDtoIconEnum._(String name): super(name);

  static BuiltSet<SubmitMarketplaceRequestDtoIconEnum> get values => _$submitMarketplaceRequestDtoIconEnumValues;
  static SubmitMarketplaceRequestDtoIconEnum valueOf(String name) => _$submitMarketplaceRequestDtoIconEnumValueOf(name);
}


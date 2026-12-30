//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_line_response_dto.g.dart';

/// EInvoiceLineResponseDto
///
/// Properties:
/// * [id] 
/// * [name] 
/// * [description] 
/// * [itemNumber] 
/// * [quantity] 
/// * [unit] 
/// * [unitPrice] 
/// * [priceQuantity] - The quantity the unit price is for, when it is not one.
/// * [adjustment] - Discounts (negative) and surcharges of the line, already part of the net amount.
/// * [netAmount] 
/// * [vatRate] 
@BuiltValue()
abstract class EInvoiceLineResponseDto implements Built<EInvoiceLineResponseDto, EInvoiceLineResponseDtoBuilder> {
  @BuiltValueField(wireName: r'id')
  String get id;

  @BuiltValueField(wireName: r'name')
  String get name;

  @BuiltValueField(wireName: r'description')
  String get description;

  @BuiltValueField(wireName: r'itemNumber')
  String get itemNumber;

  @BuiltValueField(wireName: r'quantity')
  String get quantity;

  @BuiltValueField(wireName: r'unit')
  String get unit;

  @BuiltValueField(wireName: r'unitPrice')
  String get unitPrice;

  /// The quantity the unit price is for, when it is not one.
  @BuiltValueField(wireName: r'priceQuantity')
  String get priceQuantity;

  /// Discounts (negative) and surcharges of the line, already part of the net amount.
  @BuiltValueField(wireName: r'adjustment')
  String get adjustment;

  @BuiltValueField(wireName: r'netAmount')
  String get netAmount;

  @BuiltValueField(wireName: r'vatRate')
  String get vatRate;

  EInvoiceLineResponseDto._();

  factory EInvoiceLineResponseDto([void updates(EInvoiceLineResponseDtoBuilder b)]) = _$EInvoiceLineResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceLineResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceLineResponseDto> get serializer => _$EInvoiceLineResponseDtoSerializer();
}

class _$EInvoiceLineResponseDtoSerializer implements PrimitiveSerializer<EInvoiceLineResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceLineResponseDto, _$EInvoiceLineResponseDto];

  @override
  final String wireName = r'EInvoiceLineResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceLineResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'id';
    yield serializers.serialize(
      object.id,
      specifiedType: const FullType(String),
    );
    yield r'name';
    yield serializers.serialize(
      object.name,
      specifiedType: const FullType(String),
    );
    yield r'description';
    yield serializers.serialize(
      object.description,
      specifiedType: const FullType(String),
    );
    yield r'itemNumber';
    yield serializers.serialize(
      object.itemNumber,
      specifiedType: const FullType(String),
    );
    yield r'quantity';
    yield serializers.serialize(
      object.quantity,
      specifiedType: const FullType(String),
    );
    yield r'unit';
    yield serializers.serialize(
      object.unit,
      specifiedType: const FullType(String),
    );
    yield r'unitPrice';
    yield serializers.serialize(
      object.unitPrice,
      specifiedType: const FullType(String),
    );
    yield r'priceQuantity';
    yield serializers.serialize(
      object.priceQuantity,
      specifiedType: const FullType(String),
    );
    yield r'adjustment';
    yield serializers.serialize(
      object.adjustment,
      specifiedType: const FullType(String),
    );
    yield r'netAmount';
    yield serializers.serialize(
      object.netAmount,
      specifiedType: const FullType(String),
    );
    yield r'vatRate';
    yield serializers.serialize(
      object.vatRate,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceLineResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceLineResponseDtoBuilder result,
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
        case r'itemNumber':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.itemNumber = valueDes;
          break;
        case r'quantity':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.quantity = valueDes;
          break;
        case r'unit':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.unit = valueDes;
          break;
        case r'unitPrice':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.unitPrice = valueDes;
          break;
        case r'priceQuantity':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.priceQuantity = valueDes;
          break;
        case r'adjustment':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.adjustment = valueDes;
          break;
        case r'netAmount':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.netAmount = valueDes;
          break;
        case r'vatRate':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.vatRate = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoiceLineResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceLineResponseDtoBuilder();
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


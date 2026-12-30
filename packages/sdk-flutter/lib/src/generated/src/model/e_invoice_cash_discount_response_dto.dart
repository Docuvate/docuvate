//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_cash_discount_response_dto.g.dart';

/// EInvoiceCashDiscountResponseDto
///
/// Properties:
/// * [percent] 
/// * [days] 
/// * [until] - Last day, counted from the invoice date.
/// * [basis] 
@BuiltValue()
abstract class EInvoiceCashDiscountResponseDto implements Built<EInvoiceCashDiscountResponseDto, EInvoiceCashDiscountResponseDtoBuilder> {
  @BuiltValueField(wireName: r'percent')
  String get percent;

  @BuiltValueField(wireName: r'days')
  num get days;

  /// Last day, counted from the invoice date.
  @BuiltValueField(wireName: r'until')
  String get until;

  @BuiltValueField(wireName: r'basis')
  String get basis;

  EInvoiceCashDiscountResponseDto._();

  factory EInvoiceCashDiscountResponseDto([void updates(EInvoiceCashDiscountResponseDtoBuilder b)]) = _$EInvoiceCashDiscountResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceCashDiscountResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceCashDiscountResponseDto> get serializer => _$EInvoiceCashDiscountResponseDtoSerializer();
}

class _$EInvoiceCashDiscountResponseDtoSerializer implements PrimitiveSerializer<EInvoiceCashDiscountResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceCashDiscountResponseDto, _$EInvoiceCashDiscountResponseDto];

  @override
  final String wireName = r'EInvoiceCashDiscountResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceCashDiscountResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'percent';
    yield serializers.serialize(
      object.percent,
      specifiedType: const FullType(String),
    );
    yield r'days';
    yield serializers.serialize(
      object.days,
      specifiedType: const FullType(num),
    );
    yield r'until';
    yield serializers.serialize(
      object.until,
      specifiedType: const FullType(String),
    );
    yield r'basis';
    yield serializers.serialize(
      object.basis,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceCashDiscountResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceCashDiscountResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'percent':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.percent = valueDes;
          break;
        case r'days':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.days = valueDes;
          break;
        case r'until':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.until = valueDes;
          break;
        case r'basis':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.basis = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoiceCashDiscountResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceCashDiscountResponseDtoBuilder();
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


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_adjustment_response_dto.g.dart';

/// EInvoiceAdjustmentResponseDto
///
/// Properties:
/// * [charge] 
/// * [amount] 
/// * [reason] 
@BuiltValue()
abstract class EInvoiceAdjustmentResponseDto implements Built<EInvoiceAdjustmentResponseDto, EInvoiceAdjustmentResponseDtoBuilder> {
  @BuiltValueField(wireName: r'charge')
  bool get charge;

  @BuiltValueField(wireName: r'amount')
  String get amount;

  @BuiltValueField(wireName: r'reason')
  String get reason;

  EInvoiceAdjustmentResponseDto._();

  factory EInvoiceAdjustmentResponseDto([void updates(EInvoiceAdjustmentResponseDtoBuilder b)]) = _$EInvoiceAdjustmentResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceAdjustmentResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceAdjustmentResponseDto> get serializer => _$EInvoiceAdjustmentResponseDtoSerializer();
}

class _$EInvoiceAdjustmentResponseDtoSerializer implements PrimitiveSerializer<EInvoiceAdjustmentResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceAdjustmentResponseDto, _$EInvoiceAdjustmentResponseDto];

  @override
  final String wireName = r'EInvoiceAdjustmentResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceAdjustmentResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'charge';
    yield serializers.serialize(
      object.charge,
      specifiedType: const FullType(bool),
    );
    yield r'amount';
    yield serializers.serialize(
      object.amount,
      specifiedType: const FullType(String),
    );
    yield r'reason';
    yield serializers.serialize(
      object.reason,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceAdjustmentResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceAdjustmentResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'charge':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.charge = valueDes;
          break;
        case r'amount':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.amount = valueDes;
          break;
        case r'reason':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.reason = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoiceAdjustmentResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceAdjustmentResponseDtoBuilder();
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


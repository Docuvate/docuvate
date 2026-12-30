//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_totals_response_dto.g.dart';

/// EInvoiceTotalsResponseDto
///
/// Properties:
/// * [linesNet] 
/// * [net] 
/// * [vat] 
/// * [gross] 
/// * [prepaid] 
/// * [rounding] 
/// * [due] 
@BuiltValue()
abstract class EInvoiceTotalsResponseDto implements Built<EInvoiceTotalsResponseDto, EInvoiceTotalsResponseDtoBuilder> {
  @BuiltValueField(wireName: r'linesNet')
  String get linesNet;

  @BuiltValueField(wireName: r'net')
  String get net;

  @BuiltValueField(wireName: r'vat')
  String get vat;

  @BuiltValueField(wireName: r'gross')
  String get gross;

  @BuiltValueField(wireName: r'prepaid')
  String get prepaid;

  @BuiltValueField(wireName: r'rounding')
  String get rounding;

  @BuiltValueField(wireName: r'due')
  String get due;

  EInvoiceTotalsResponseDto._();

  factory EInvoiceTotalsResponseDto([void updates(EInvoiceTotalsResponseDtoBuilder b)]) = _$EInvoiceTotalsResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceTotalsResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceTotalsResponseDto> get serializer => _$EInvoiceTotalsResponseDtoSerializer();
}

class _$EInvoiceTotalsResponseDtoSerializer implements PrimitiveSerializer<EInvoiceTotalsResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceTotalsResponseDto, _$EInvoiceTotalsResponseDto];

  @override
  final String wireName = r'EInvoiceTotalsResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceTotalsResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'linesNet';
    yield serializers.serialize(
      object.linesNet,
      specifiedType: const FullType(String),
    );
    yield r'net';
    yield serializers.serialize(
      object.net,
      specifiedType: const FullType(String),
    );
    yield r'vat';
    yield serializers.serialize(
      object.vat,
      specifiedType: const FullType(String),
    );
    yield r'gross';
    yield serializers.serialize(
      object.gross,
      specifiedType: const FullType(String),
    );
    yield r'prepaid';
    yield serializers.serialize(
      object.prepaid,
      specifiedType: const FullType(String),
    );
    yield r'rounding';
    yield serializers.serialize(
      object.rounding,
      specifiedType: const FullType(String),
    );
    yield r'due';
    yield serializers.serialize(
      object.due,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceTotalsResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceTotalsResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'linesNet':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.linesNet = valueDes;
          break;
        case r'net':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.net = valueDes;
          break;
        case r'vat':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.vat = valueDes;
          break;
        case r'gross':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.gross = valueDes;
          break;
        case r'prepaid':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.prepaid = valueDes;
          break;
        case r'rounding':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.rounding = valueDes;
          break;
        case r'due':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.due = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoiceTotalsResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceTotalsResponseDtoBuilder();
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


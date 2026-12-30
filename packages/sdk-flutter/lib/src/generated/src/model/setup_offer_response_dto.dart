//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:docuvate/src/generated/src/model/setup_proposal_response_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'setup_offer_response_dto.g.dart';

/// SetupOfferResponseDto
///
/// Properties:
/// * [proposal] 
@BuiltValue()
abstract class SetupOfferResponseDto implements Built<SetupOfferResponseDto, SetupOfferResponseDtoBuilder> {
  @BuiltValueField(wireName: r'proposal')
  SetupProposalResponseDto get proposal;

  SetupOfferResponseDto._();

  factory SetupOfferResponseDto([void updates(SetupOfferResponseDtoBuilder b)]) = _$SetupOfferResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SetupOfferResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SetupOfferResponseDto> get serializer => _$SetupOfferResponseDtoSerializer();
}

class _$SetupOfferResponseDtoSerializer implements PrimitiveSerializer<SetupOfferResponseDto> {
  @override
  final Iterable<Type> types = const [SetupOfferResponseDto, _$SetupOfferResponseDto];

  @override
  final String wireName = r'SetupOfferResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SetupOfferResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'proposal';
    yield serializers.serialize(
      object.proposal,
      specifiedType: const FullType(SetupProposalResponseDto),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    SetupOfferResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SetupOfferResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'proposal':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(SetupProposalResponseDto),
          ) as SetupProposalResponseDto;
          result.proposal.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SetupOfferResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SetupOfferResponseDtoBuilder();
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


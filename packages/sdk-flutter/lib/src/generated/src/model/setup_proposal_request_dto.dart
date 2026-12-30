//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'setup_proposal_request_dto.g.dart';

/// SetupProposalRequestDto
///
/// Properties:
/// * [documentIds] 
@BuiltValue()
abstract class SetupProposalRequestDto implements Built<SetupProposalRequestDto, SetupProposalRequestDtoBuilder> {
  @BuiltValueField(wireName: r'documentIds')
  BuiltList<String> get documentIds;

  SetupProposalRequestDto._();

  factory SetupProposalRequestDto([void updates(SetupProposalRequestDtoBuilder b)]) = _$SetupProposalRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SetupProposalRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SetupProposalRequestDto> get serializer => _$SetupProposalRequestDtoSerializer();
}

class _$SetupProposalRequestDtoSerializer implements PrimitiveSerializer<SetupProposalRequestDto> {
  @override
  final Iterable<Type> types = const [SetupProposalRequestDto, _$SetupProposalRequestDto];

  @override
  final String wireName = r'SetupProposalRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SetupProposalRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'documentIds';
    yield serializers.serialize(
      object.documentIds,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    SetupProposalRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SetupProposalRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'documentIds':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.documentIds.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SetupProposalRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SetupProposalRequestDtoBuilder();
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


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:docuvate/src/generated/src/model/setup_proposal_schema_response_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'setup_proposal_response_dto.g.dart';

/// SetupProposalResponseDto
///
/// Properties:
/// * [labelSet] 
/// * [folders] 
/// * [schemas] 
/// * [unknown] 
@BuiltValue()
abstract class SetupProposalResponseDto implements Built<SetupProposalResponseDto, SetupProposalResponseDtoBuilder> {
  @BuiltValueField(wireName: r'labelSet')
  String get labelSet;

  @BuiltValueField(wireName: r'folders')
  BuiltList<String> get folders;

  @BuiltValueField(wireName: r'schemas')
  BuiltList<SetupProposalSchemaResponseDto> get schemas;

  @BuiltValueField(wireName: r'unknown')
  BuiltList<String> get unknown;

  SetupProposalResponseDto._();

  factory SetupProposalResponseDto([void updates(SetupProposalResponseDtoBuilder b)]) = _$SetupProposalResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SetupProposalResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SetupProposalResponseDto> get serializer => _$SetupProposalResponseDtoSerializer();
}

class _$SetupProposalResponseDtoSerializer implements PrimitiveSerializer<SetupProposalResponseDto> {
  @override
  final Iterable<Type> types = const [SetupProposalResponseDto, _$SetupProposalResponseDto];

  @override
  final String wireName = r'SetupProposalResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SetupProposalResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'labelSet';
    yield serializers.serialize(
      object.labelSet,
      specifiedType: const FullType(String),
    );
    yield r'folders';
    yield serializers.serialize(
      object.folders,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
    yield r'schemas';
    yield serializers.serialize(
      object.schemas,
      specifiedType: const FullType(BuiltList, [FullType(SetupProposalSchemaResponseDto)]),
    );
    yield r'unknown';
    yield serializers.serialize(
      object.unknown,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    SetupProposalResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SetupProposalResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'labelSet':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.labelSet = valueDes;
          break;
        case r'folders':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.folders.replace(valueDes);
          break;
        case r'schemas':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(SetupProposalSchemaResponseDto)]),
          ) as BuiltList<SetupProposalSchemaResponseDto>;
          result.schemas.replace(valueDes);
          break;
        case r'unknown':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.unknown.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SetupProposalResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SetupProposalResponseDtoBuilder();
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


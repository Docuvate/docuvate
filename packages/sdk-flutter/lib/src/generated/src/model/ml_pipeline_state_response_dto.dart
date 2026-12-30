//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/json_object.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'ml_pipeline_state_response_dto.g.dart';

/// MlPipelineStateResponseDto
///
/// Properties:
/// * [stateVersion] 
/// * [activeRevision] 
/// * [candidateRevision] 
/// * [candidateMode] 
/// * [experimentalEnabled] 
/// * [catalogAvailable] 
/// * [slots] 
/// * [rankerModels] 
/// * [brokenArtifacts] 
/// * [profiles] 
/// * [runs] 
@BuiltValue()
abstract class MlPipelineStateResponseDto implements Built<MlPipelineStateResponseDto, MlPipelineStateResponseDtoBuilder> {
  @BuiltValueField(wireName: r'stateVersion')
  num get stateVersion;

  @BuiltValueField(wireName: r'activeRevision')
  num get activeRevision;

  @BuiltValueField(wireName: r'candidateRevision')
  num get candidateRevision;

  @BuiltValueField(wireName: r'candidateMode')
  MlPipelineStateResponseDtoCandidateModeEnum get candidateMode;
  // enum candidateModeEnum {  off,  shadow,  review,  };

  @BuiltValueField(wireName: r'experimentalEnabled')
  bool get experimentalEnabled;

  @BuiltValueField(wireName: r'catalogAvailable')
  bool get catalogAvailable;

  @BuiltValueField(wireName: r'slots')
  BuiltList<JsonObject> get slots;

  @BuiltValueField(wireName: r'rankerModels')
  BuiltList<JsonObject> get rankerModels;

  @BuiltValueField(wireName: r'brokenArtifacts')
  BuiltList<JsonObject> get brokenArtifacts;

  @BuiltValueField(wireName: r'profiles')
  BuiltList<JsonObject> get profiles;

  @BuiltValueField(wireName: r'runs')
  BuiltList<JsonObject> get runs;

  MlPipelineStateResponseDto._();

  factory MlPipelineStateResponseDto([void updates(MlPipelineStateResponseDtoBuilder b)]) = _$MlPipelineStateResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(MlPipelineStateResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<MlPipelineStateResponseDto> get serializer => _$MlPipelineStateResponseDtoSerializer();
}

class _$MlPipelineStateResponseDtoSerializer implements PrimitiveSerializer<MlPipelineStateResponseDto> {
  @override
  final Iterable<Type> types = const [MlPipelineStateResponseDto, _$MlPipelineStateResponseDto];

  @override
  final String wireName = r'MlPipelineStateResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    MlPipelineStateResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'stateVersion';
    yield serializers.serialize(
      object.stateVersion,
      specifiedType: const FullType(num),
    );
    yield r'activeRevision';
    yield serializers.serialize(
      object.activeRevision,
      specifiedType: const FullType(num),
    );
    yield r'candidateRevision';
    yield serializers.serialize(
      object.candidateRevision,
      specifiedType: const FullType(num),
    );
    yield r'candidateMode';
    yield serializers.serialize(
      object.candidateMode,
      specifiedType: const FullType(MlPipelineStateResponseDtoCandidateModeEnum),
    );
    yield r'experimentalEnabled';
    yield serializers.serialize(
      object.experimentalEnabled,
      specifiedType: const FullType(bool),
    );
    yield r'catalogAvailable';
    yield serializers.serialize(
      object.catalogAvailable,
      specifiedType: const FullType(bool),
    );
    yield r'slots';
    yield serializers.serialize(
      object.slots,
      specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
    );
    yield r'rankerModels';
    yield serializers.serialize(
      object.rankerModels,
      specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
    );
    yield r'brokenArtifacts';
    yield serializers.serialize(
      object.brokenArtifacts,
      specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
    );
    yield r'profiles';
    yield serializers.serialize(
      object.profiles,
      specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
    );
    yield r'runs';
    yield serializers.serialize(
      object.runs,
      specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    MlPipelineStateResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required MlPipelineStateResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'stateVersion':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.stateVersion = valueDes;
          break;
        case r'activeRevision':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.activeRevision = valueDes;
          break;
        case r'candidateRevision':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.candidateRevision = valueDes;
          break;
        case r'candidateMode':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(MlPipelineStateResponseDtoCandidateModeEnum),
          ) as MlPipelineStateResponseDtoCandidateModeEnum;
          result.candidateMode = valueDes;
          break;
        case r'experimentalEnabled':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.experimentalEnabled = valueDes;
          break;
        case r'catalogAvailable':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.catalogAvailable = valueDes;
          break;
        case r'slots':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
          ) as BuiltList<JsonObject>;
          result.slots.replace(valueDes);
          break;
        case r'rankerModels':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
          ) as BuiltList<JsonObject>;
          result.rankerModels.replace(valueDes);
          break;
        case r'brokenArtifacts':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
          ) as BuiltList<JsonObject>;
          result.brokenArtifacts.replace(valueDes);
          break;
        case r'profiles':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
          ) as BuiltList<JsonObject>;
          result.profiles.replace(valueDes);
          break;
        case r'runs':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(JsonObject)]),
          ) as BuiltList<JsonObject>;
          result.runs.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  MlPipelineStateResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = MlPipelineStateResponseDtoBuilder();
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

class MlPipelineStateResponseDtoCandidateModeEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'off')
  static const MlPipelineStateResponseDtoCandidateModeEnum off = _$mlPipelineStateResponseDtoCandidateModeEnum_off;
  @BuiltValueEnumConst(wireName: r'shadow')
  static const MlPipelineStateResponseDtoCandidateModeEnum shadow = _$mlPipelineStateResponseDtoCandidateModeEnum_shadow;
  @BuiltValueEnumConst(wireName: r'review')
  static const MlPipelineStateResponseDtoCandidateModeEnum review = _$mlPipelineStateResponseDtoCandidateModeEnum_review;

  static Serializer<MlPipelineStateResponseDtoCandidateModeEnum> get serializer => _$mlPipelineStateResponseDtoCandidateModeEnumSerializer;

  const MlPipelineStateResponseDtoCandidateModeEnum._(String name): super(name);

  static BuiltSet<MlPipelineStateResponseDtoCandidateModeEnum> get values => _$mlPipelineStateResponseDtoCandidateModeEnumValues;
  static MlPipelineStateResponseDtoCandidateModeEnum valueOf(String name) => _$mlPipelineStateResponseDtoCandidateModeEnumValueOf(name);
}


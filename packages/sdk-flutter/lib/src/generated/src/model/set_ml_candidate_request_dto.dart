//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'set_ml_candidate_request_dto.g.dart';

/// SetMlCandidateRequestDto
///
/// Properties:
/// * [revision] 
/// * [mode] 
/// * [enableInOwnWorkspace] - Turn the research models on for the administrator's own workspace if needed
/// * [expectedStateVersion] 
@BuiltValue()
abstract class SetMlCandidateRequestDto implements Built<SetMlCandidateRequestDto, SetMlCandidateRequestDtoBuilder> {
  @BuiltValueField(wireName: r'revision')
  num? get revision;

  @BuiltValueField(wireName: r'mode')
  SetMlCandidateRequestDtoModeEnum get mode;
  // enum modeEnum {  off,  shadow,  review,  };

  /// Turn the research models on for the administrator's own workspace if needed
  @BuiltValueField(wireName: r'enableInOwnWorkspace')
  bool? get enableInOwnWorkspace;

  @BuiltValueField(wireName: r'expectedStateVersion')
  num get expectedStateVersion;

  SetMlCandidateRequestDto._();

  factory SetMlCandidateRequestDto([void updates(SetMlCandidateRequestDtoBuilder b)]) = _$SetMlCandidateRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SetMlCandidateRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SetMlCandidateRequestDto> get serializer => _$SetMlCandidateRequestDtoSerializer();
}

class _$SetMlCandidateRequestDtoSerializer implements PrimitiveSerializer<SetMlCandidateRequestDto> {
  @override
  final Iterable<Type> types = const [SetMlCandidateRequestDto, _$SetMlCandidateRequestDto];

  @override
  final String wireName = r'SetMlCandidateRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SetMlCandidateRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    if (object.revision != null) {
      yield r'revision';
      yield serializers.serialize(
        object.revision,
        specifiedType: const FullType(num),
      );
    }
    yield r'mode';
    yield serializers.serialize(
      object.mode,
      specifiedType: const FullType(SetMlCandidateRequestDtoModeEnum),
    );
    if (object.enableInOwnWorkspace != null) {
      yield r'enableInOwnWorkspace';
      yield serializers.serialize(
        object.enableInOwnWorkspace,
        specifiedType: const FullType(bool),
      );
    }
    yield r'expectedStateVersion';
    yield serializers.serialize(
      object.expectedStateVersion,
      specifiedType: const FullType(num),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    SetMlCandidateRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SetMlCandidateRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'revision':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.revision = valueDes;
          break;
        case r'mode':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(SetMlCandidateRequestDtoModeEnum),
          ) as SetMlCandidateRequestDtoModeEnum;
          result.mode = valueDes;
          break;
        case r'enableInOwnWorkspace':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.enableInOwnWorkspace = valueDes;
          break;
        case r'expectedStateVersion':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.expectedStateVersion = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SetMlCandidateRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SetMlCandidateRequestDtoBuilder();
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

class SetMlCandidateRequestDtoModeEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'off')
  static const SetMlCandidateRequestDtoModeEnum off = _$setMlCandidateRequestDtoModeEnum_off;
  @BuiltValueEnumConst(wireName: r'shadow')
  static const SetMlCandidateRequestDtoModeEnum shadow = _$setMlCandidateRequestDtoModeEnum_shadow;
  @BuiltValueEnumConst(wireName: r'review')
  static const SetMlCandidateRequestDtoModeEnum review = _$setMlCandidateRequestDtoModeEnum_review;

  static Serializer<SetMlCandidateRequestDtoModeEnum> get serializer => _$setMlCandidateRequestDtoModeEnumSerializer;

  const SetMlCandidateRequestDtoModeEnum._(String name): super(name);

  static BuiltSet<SetMlCandidateRequestDtoModeEnum> get values => _$setMlCandidateRequestDtoModeEnumValues;
  static SetMlCandidateRequestDtoModeEnum valueOf(String name) => _$setMlCandidateRequestDtoModeEnumValueOf(name);
}


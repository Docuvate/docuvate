//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'ml_field_suggestion_response_dto.g.dart';

/// MlFieldSuggestionResponseDto
///
/// Properties:
/// * [id] 
/// * [fieldKey] 
/// * [value] 
/// * [confidence] 
/// * [page] 
/// * [bbox] 
/// * [revision] 
/// * [implementationId] 
@BuiltValue()
abstract class MlFieldSuggestionResponseDto implements Built<MlFieldSuggestionResponseDto, MlFieldSuggestionResponseDtoBuilder> {
  @BuiltValueField(wireName: r'id')
  String get id;

  @BuiltValueField(wireName: r'fieldKey')
  String get fieldKey;

  @BuiltValueField(wireName: r'value')
  String get value;

  @BuiltValueField(wireName: r'confidence')
  num get confidence;

  @BuiltValueField(wireName: r'page')
  num get page;

  @BuiltValueField(wireName: r'bbox')
  BuiltList<num> get bbox;

  @BuiltValueField(wireName: r'revision')
  num get revision;

  @BuiltValueField(wireName: r'implementationId')
  String get implementationId;

  MlFieldSuggestionResponseDto._();

  factory MlFieldSuggestionResponseDto([void updates(MlFieldSuggestionResponseDtoBuilder b)]) = _$MlFieldSuggestionResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(MlFieldSuggestionResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<MlFieldSuggestionResponseDto> get serializer => _$MlFieldSuggestionResponseDtoSerializer();
}

class _$MlFieldSuggestionResponseDtoSerializer implements PrimitiveSerializer<MlFieldSuggestionResponseDto> {
  @override
  final Iterable<Type> types = const [MlFieldSuggestionResponseDto, _$MlFieldSuggestionResponseDto];

  @override
  final String wireName = r'MlFieldSuggestionResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    MlFieldSuggestionResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'id';
    yield serializers.serialize(
      object.id,
      specifiedType: const FullType(String),
    );
    yield r'fieldKey';
    yield serializers.serialize(
      object.fieldKey,
      specifiedType: const FullType(String),
    );
    yield r'value';
    yield serializers.serialize(
      object.value,
      specifiedType: const FullType(String),
    );
    yield r'confidence';
    yield serializers.serialize(
      object.confidence,
      specifiedType: const FullType(num),
    );
    yield r'page';
    yield serializers.serialize(
      object.page,
      specifiedType: const FullType(num),
    );
    yield r'bbox';
    yield serializers.serialize(
      object.bbox,
      specifiedType: const FullType(BuiltList, [FullType(num)]),
    );
    yield r'revision';
    yield serializers.serialize(
      object.revision,
      specifiedType: const FullType(num),
    );
    yield r'implementationId';
    yield serializers.serialize(
      object.implementationId,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    MlFieldSuggestionResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required MlFieldSuggestionResponseDtoBuilder result,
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
        case r'fieldKey':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.fieldKey = valueDes;
          break;
        case r'value':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.value = valueDes;
          break;
        case r'confidence':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.confidence = valueDes;
          break;
        case r'page':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.page = valueDes;
          break;
        case r'bbox':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(num)]),
          ) as BuiltList<num>;
          result.bbox.replace(valueDes);
          break;
        case r'revision':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.revision = valueDes;
          break;
        case r'implementationId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.implementationId = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  MlFieldSuggestionResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = MlFieldSuggestionResponseDtoBuilder();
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


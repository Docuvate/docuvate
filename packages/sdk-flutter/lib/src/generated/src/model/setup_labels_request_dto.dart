//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:docuvate/src/generated/src/model/setup_label_request_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'setup_labels_request_dto.g.dart';

/// SetupLabelsRequestDto
///
/// Properties:
/// * [labels] 
@BuiltValue()
abstract class SetupLabelsRequestDto implements Built<SetupLabelsRequestDto, SetupLabelsRequestDtoBuilder> {
  @BuiltValueField(wireName: r'labels')
  BuiltList<SetupLabelRequestDto> get labels;

  SetupLabelsRequestDto._();

  factory SetupLabelsRequestDto([void updates(SetupLabelsRequestDtoBuilder b)]) = _$SetupLabelsRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SetupLabelsRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SetupLabelsRequestDto> get serializer => _$SetupLabelsRequestDtoSerializer();
}

class _$SetupLabelsRequestDtoSerializer implements PrimitiveSerializer<SetupLabelsRequestDto> {
  @override
  final Iterable<Type> types = const [SetupLabelsRequestDto, _$SetupLabelsRequestDto];

  @override
  final String wireName = r'SetupLabelsRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SetupLabelsRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'labels';
    yield serializers.serialize(
      object.labels,
      specifiedType: const FullType(BuiltList, [FullType(SetupLabelRequestDto)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    SetupLabelsRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SetupLabelsRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'labels':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(SetupLabelRequestDto)]),
          ) as BuiltList<SetupLabelRequestDto>;
          result.labels.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SetupLabelsRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SetupLabelsRequestDtoBuilder();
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


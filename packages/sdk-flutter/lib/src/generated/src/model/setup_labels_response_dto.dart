//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:docuvate/src/generated/src/model/setup_label_response_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'setup_labels_response_dto.g.dart';

/// SetupLabelsResponseDto
///
/// Properties:
/// * [items] 
@BuiltValue()
abstract class SetupLabelsResponseDto implements Built<SetupLabelsResponseDto, SetupLabelsResponseDtoBuilder> {
  @BuiltValueField(wireName: r'items')
  BuiltList<SetupLabelResponseDto> get items;

  SetupLabelsResponseDto._();

  factory SetupLabelsResponseDto([void updates(SetupLabelsResponseDtoBuilder b)]) = _$SetupLabelsResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SetupLabelsResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SetupLabelsResponseDto> get serializer => _$SetupLabelsResponseDtoSerializer();
}

class _$SetupLabelsResponseDtoSerializer implements PrimitiveSerializer<SetupLabelsResponseDto> {
  @override
  final Iterable<Type> types = const [SetupLabelsResponseDto, _$SetupLabelsResponseDto];

  @override
  final String wireName = r'SetupLabelsResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SetupLabelsResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'items';
    yield serializers.serialize(
      object.items,
      specifiedType: const FullType(BuiltList, [FullType(SetupLabelResponseDto)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    SetupLabelsResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SetupLabelsResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'items':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(SetupLabelResponseDto)]),
          ) as BuiltList<SetupLabelResponseDto>;
          result.items.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SetupLabelsResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SetupLabelsResponseDtoBuilder();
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


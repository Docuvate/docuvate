//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'adopt_label_set_request_dto.g.dart';

/// AdoptLabelSetRequestDto
///
/// Properties:
/// * [labels] 
@BuiltValue()
abstract class AdoptLabelSetRequestDto implements Built<AdoptLabelSetRequestDto, AdoptLabelSetRequestDtoBuilder> {
  @BuiltValueField(wireName: r'labels')
  BuiltList<String>? get labels;

  AdoptLabelSetRequestDto._();

  factory AdoptLabelSetRequestDto([void updates(AdoptLabelSetRequestDtoBuilder b)]) = _$AdoptLabelSetRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(AdoptLabelSetRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<AdoptLabelSetRequestDto> get serializer => _$AdoptLabelSetRequestDtoSerializer();
}

class _$AdoptLabelSetRequestDtoSerializer implements PrimitiveSerializer<AdoptLabelSetRequestDto> {
  @override
  final Iterable<Type> types = const [AdoptLabelSetRequestDto, _$AdoptLabelSetRequestDto];

  @override
  final String wireName = r'AdoptLabelSetRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    AdoptLabelSetRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    if (object.labels != null) {
      yield r'labels';
      yield serializers.serialize(
        object.labels,
        specifiedType: const FullType(BuiltList, [FullType(String)]),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    AdoptLabelSetRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required AdoptLabelSetRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'labels':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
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
  AdoptLabelSetRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = AdoptLabelSetRequestDtoBuilder();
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


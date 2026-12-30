//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'publish_data_rows_request_dto.g.dart';

/// PublishDataRowsRequestDto
///
/// Properties:
/// * [documentIds] 
@BuiltValue()
abstract class PublishDataRowsRequestDto implements Built<PublishDataRowsRequestDto, PublishDataRowsRequestDtoBuilder> {
  @BuiltValueField(wireName: r'documentIds')
  BuiltList<String> get documentIds;

  PublishDataRowsRequestDto._();

  factory PublishDataRowsRequestDto([void updates(PublishDataRowsRequestDtoBuilder b)]) = _$PublishDataRowsRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(PublishDataRowsRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<PublishDataRowsRequestDto> get serializer => _$PublishDataRowsRequestDtoSerializer();
}

class _$PublishDataRowsRequestDtoSerializer implements PrimitiveSerializer<PublishDataRowsRequestDto> {
  @override
  final Iterable<Type> types = const [PublishDataRowsRequestDto, _$PublishDataRowsRequestDto];

  @override
  final String wireName = r'PublishDataRowsRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    PublishDataRowsRequestDto object, {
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
    PublishDataRowsRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required PublishDataRowsRequestDtoBuilder result,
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
  PublishDataRowsRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = PublishDataRowsRequestDtoBuilder();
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


//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'review_marketplace_submission_request_dto.g.dart';

/// ReviewMarketplaceSubmissionRequestDto
///
/// Properties:
/// * [decision] 
/// * [note] 
@BuiltValue()
abstract class ReviewMarketplaceSubmissionRequestDto implements Built<ReviewMarketplaceSubmissionRequestDto, ReviewMarketplaceSubmissionRequestDtoBuilder> {
  @BuiltValueField(wireName: r'decision')
  ReviewMarketplaceSubmissionRequestDtoDecisionEnum get decision;
  // enum decisionEnum {  publish,  reject,  };

  @BuiltValueField(wireName: r'note')
  String? get note;

  ReviewMarketplaceSubmissionRequestDto._();

  factory ReviewMarketplaceSubmissionRequestDto([void updates(ReviewMarketplaceSubmissionRequestDtoBuilder b)]) = _$ReviewMarketplaceSubmissionRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(ReviewMarketplaceSubmissionRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<ReviewMarketplaceSubmissionRequestDto> get serializer => _$ReviewMarketplaceSubmissionRequestDtoSerializer();
}

class _$ReviewMarketplaceSubmissionRequestDtoSerializer implements PrimitiveSerializer<ReviewMarketplaceSubmissionRequestDto> {
  @override
  final Iterable<Type> types = const [ReviewMarketplaceSubmissionRequestDto, _$ReviewMarketplaceSubmissionRequestDto];

  @override
  final String wireName = r'ReviewMarketplaceSubmissionRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    ReviewMarketplaceSubmissionRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'decision';
    yield serializers.serialize(
      object.decision,
      specifiedType: const FullType(ReviewMarketplaceSubmissionRequestDtoDecisionEnum),
    );
    if (object.note != null) {
      yield r'note';
      yield serializers.serialize(
        object.note,
        specifiedType: const FullType(String),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    ReviewMarketplaceSubmissionRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required ReviewMarketplaceSubmissionRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'decision':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(ReviewMarketplaceSubmissionRequestDtoDecisionEnum),
          ) as ReviewMarketplaceSubmissionRequestDtoDecisionEnum;
          result.decision = valueDes;
          break;
        case r'note':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.note = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  ReviewMarketplaceSubmissionRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = ReviewMarketplaceSubmissionRequestDtoBuilder();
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

class ReviewMarketplaceSubmissionRequestDtoDecisionEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'publish')
  static const ReviewMarketplaceSubmissionRequestDtoDecisionEnum publish = _$reviewMarketplaceSubmissionRequestDtoDecisionEnum_publish;
  @BuiltValueEnumConst(wireName: r'reject')
  static const ReviewMarketplaceSubmissionRequestDtoDecisionEnum reject = _$reviewMarketplaceSubmissionRequestDtoDecisionEnum_reject;

  static Serializer<ReviewMarketplaceSubmissionRequestDtoDecisionEnum> get serializer => _$reviewMarketplaceSubmissionRequestDtoDecisionEnumSerializer;

  const ReviewMarketplaceSubmissionRequestDtoDecisionEnum._(String name): super(name);

  static BuiltSet<ReviewMarketplaceSubmissionRequestDtoDecisionEnum> get values => _$reviewMarketplaceSubmissionRequestDtoDecisionEnumValues;
  static ReviewMarketplaceSubmissionRequestDtoDecisionEnum valueOf(String name) => _$reviewMarketplaceSubmissionRequestDtoDecisionEnumValueOf(name);
}


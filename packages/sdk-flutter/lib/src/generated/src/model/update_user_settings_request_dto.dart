//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'update_user_settings_request_dto.g.dart';

/// UpdateUserSettingsRequestDto
///
/// Properties:
/// * [preferredExtractorEngine] 
/// * [useArenaWinnerAsDefault] 
/// * [fieldExtractionConfidenceGateEnabled] 
/// * [fieldExtractionRequiredLabelIds] 
/// * [advancedFeaturesEnabled] 
/// * [themePreference] 
/// * [locale] 
/// * [documentsView] 
/// * [labelsView] 
/// * [schemasView] 
/// * [connectorsView] 
/// * [connectorSides] 
/// * [setupSeen] 
@BuiltValue()
abstract class UpdateUserSettingsRequestDto implements Built<UpdateUserSettingsRequestDto, UpdateUserSettingsRequestDtoBuilder> {
  @BuiltValueField(wireName: r'preferredExtractorEngine')
  String? get preferredExtractorEngine;

  @BuiltValueField(wireName: r'useArenaWinnerAsDefault')
  bool? get useArenaWinnerAsDefault;

  @BuiltValueField(wireName: r'fieldExtractionConfidenceGateEnabled')
  bool? get fieldExtractionConfidenceGateEnabled;

  @BuiltValueField(wireName: r'fieldExtractionRequiredLabelIds')
  BuiltList<String>? get fieldExtractionRequiredLabelIds;

  @BuiltValueField(wireName: r'advancedFeaturesEnabled')
  bool? get advancedFeaturesEnabled;

  @BuiltValueField(wireName: r'themePreference')
  UpdateUserSettingsRequestDtoThemePreferenceEnum? get themePreference;
  // enum themePreferenceEnum {  light,  dark,  system,  };

  @BuiltValueField(wireName: r'locale')
  UpdateUserSettingsRequestDtoLocaleEnum? get locale;
  // enum localeEnum {  de,  en,  };

  @BuiltValueField(wireName: r'documentsView')
  UpdateUserSettingsRequestDtoDocumentsViewEnum? get documentsView;
  // enum documentsViewEnum {  list,  folders,  data,  deadlines,  };

  @BuiltValueField(wireName: r'labelsView')
  UpdateUserSettingsRequestDtoLabelsViewEnum? get labelsView;
  // enum labelsViewEnum {  cards,  list,  };

  @BuiltValueField(wireName: r'schemasView')
  UpdateUserSettingsRequestDtoSchemasViewEnum? get schemasView;
  // enum schemasViewEnum {  cards,  list,  };

  @BuiltValueField(wireName: r'connectorsView')
  UpdateUserSettingsRequestDtoConnectorsViewEnum? get connectorsView;
  // enum connectorsViewEnum {  cards,  list,  };

  @BuiltValueField(wireName: r'connectorSides')
  BuiltSet<UserSettingsResponseDtoConnectorSidesEnum>? get connectorSides;
  // enum connectorSidesEnum {  source,  sink,  };

  @BuiltValueField(wireName: r'setupSeen')
  bool? get setupSeen;

  UpdateUserSettingsRequestDto._();

  factory UpdateUserSettingsRequestDto([void updates(UpdateUserSettingsRequestDtoBuilder b)]) = _$UpdateUserSettingsRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(UpdateUserSettingsRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<UpdateUserSettingsRequestDto> get serializer => _$UpdateUserSettingsRequestDtoSerializer();
}

class _$UpdateUserSettingsRequestDtoSerializer implements PrimitiveSerializer<UpdateUserSettingsRequestDto> {
  @override
  final Iterable<Type> types = const [UpdateUserSettingsRequestDto, _$UpdateUserSettingsRequestDto];

  @override
  final String wireName = r'UpdateUserSettingsRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    UpdateUserSettingsRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    if (object.preferredExtractorEngine != null) {
      yield r'preferredExtractorEngine';
      yield serializers.serialize(
        object.preferredExtractorEngine,
        specifiedType: const FullType(String),
      );
    }
    if (object.useArenaWinnerAsDefault != null) {
      yield r'useArenaWinnerAsDefault';
      yield serializers.serialize(
        object.useArenaWinnerAsDefault,
        specifiedType: const FullType(bool),
      );
    }
    if (object.fieldExtractionConfidenceGateEnabled != null) {
      yield r'fieldExtractionConfidenceGateEnabled';
      yield serializers.serialize(
        object.fieldExtractionConfidenceGateEnabled,
        specifiedType: const FullType(bool),
      );
    }
    if (object.fieldExtractionRequiredLabelIds != null) {
      yield r'fieldExtractionRequiredLabelIds';
      yield serializers.serialize(
        object.fieldExtractionRequiredLabelIds,
        specifiedType: const FullType(BuiltList, [FullType(String)]),
      );
    }
    if (object.advancedFeaturesEnabled != null) {
      yield r'advancedFeaturesEnabled';
      yield serializers.serialize(
        object.advancedFeaturesEnabled,
        specifiedType: const FullType(bool),
      );
    }
    if (object.themePreference != null) {
      yield r'themePreference';
      yield serializers.serialize(
        object.themePreference,
        specifiedType: const FullType(UpdateUserSettingsRequestDtoThemePreferenceEnum),
      );
    }
    if (object.locale != null) {
      yield r'locale';
      yield serializers.serialize(
        object.locale,
        specifiedType: const FullType(UpdateUserSettingsRequestDtoLocaleEnum),
      );
    }
    if (object.documentsView != null) {
      yield r'documentsView';
      yield serializers.serialize(
        object.documentsView,
        specifiedType: const FullType(UpdateUserSettingsRequestDtoDocumentsViewEnum),
      );
    }
    if (object.labelsView != null) {
      yield r'labelsView';
      yield serializers.serialize(
        object.labelsView,
        specifiedType: const FullType(UpdateUserSettingsRequestDtoLabelsViewEnum),
      );
    }
    if (object.schemasView != null) {
      yield r'schemasView';
      yield serializers.serialize(
        object.schemasView,
        specifiedType: const FullType(UpdateUserSettingsRequestDtoSchemasViewEnum),
      );
    }
    if (object.connectorsView != null) {
      yield r'connectorsView';
      yield serializers.serialize(
        object.connectorsView,
        specifiedType: const FullType(UpdateUserSettingsRequestDtoConnectorsViewEnum),
      );
    }
    if (object.connectorSides != null) {
      yield r'connectorSides';
      yield serializers.serialize(
        object.connectorSides,
        specifiedType: const FullType(BuiltSet, [FullType(UserSettingsResponseDtoConnectorSidesEnum)]),
      );
    }
    if (object.setupSeen != null) {
      yield r'setupSeen';
      yield serializers.serialize(
        object.setupSeen,
        specifiedType: const FullType(bool),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    UpdateUserSettingsRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required UpdateUserSettingsRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'preferredExtractorEngine':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.preferredExtractorEngine = valueDes;
          break;
        case r'useArenaWinnerAsDefault':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.useArenaWinnerAsDefault = valueDes;
          break;
        case r'fieldExtractionConfidenceGateEnabled':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.fieldExtractionConfidenceGateEnabled = valueDes;
          break;
        case r'fieldExtractionRequiredLabelIds':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.fieldExtractionRequiredLabelIds.replace(valueDes);
          break;
        case r'advancedFeaturesEnabled':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.advancedFeaturesEnabled = valueDes;
          break;
        case r'themePreference':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UpdateUserSettingsRequestDtoThemePreferenceEnum),
          ) as UpdateUserSettingsRequestDtoThemePreferenceEnum;
          result.themePreference = valueDes;
          break;
        case r'locale':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UpdateUserSettingsRequestDtoLocaleEnum),
          ) as UpdateUserSettingsRequestDtoLocaleEnum;
          result.locale = valueDes;
          break;
        case r'documentsView':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UpdateUserSettingsRequestDtoDocumentsViewEnum),
          ) as UpdateUserSettingsRequestDtoDocumentsViewEnum;
          result.documentsView = valueDes;
          break;
        case r'labelsView':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UpdateUserSettingsRequestDtoLabelsViewEnum),
          ) as UpdateUserSettingsRequestDtoLabelsViewEnum;
          result.labelsView = valueDes;
          break;
        case r'schemasView':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UpdateUserSettingsRequestDtoSchemasViewEnum),
          ) as UpdateUserSettingsRequestDtoSchemasViewEnum;
          result.schemasView = valueDes;
          break;
        case r'connectorsView':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UpdateUserSettingsRequestDtoConnectorsViewEnum),
          ) as UpdateUserSettingsRequestDtoConnectorsViewEnum;
          result.connectorsView = valueDes;
          break;
        case r'connectorSides':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltSet, [FullType(UserSettingsResponseDtoConnectorSidesEnum)]),
          ) as BuiltSet<UserSettingsResponseDtoConnectorSidesEnum>;
          result.connectorSides.replace(valueDes);
          break;
        case r'setupSeen':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.setupSeen = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  UpdateUserSettingsRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = UpdateUserSettingsRequestDtoBuilder();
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

class UpdateUserSettingsRequestDtoThemePreferenceEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'light')
  static const UpdateUserSettingsRequestDtoThemePreferenceEnum light = _$updateUserSettingsRequestDtoThemePreferenceEnum_light;
  @BuiltValueEnumConst(wireName: r'dark')
  static const UpdateUserSettingsRequestDtoThemePreferenceEnum dark = _$updateUserSettingsRequestDtoThemePreferenceEnum_dark;
  @BuiltValueEnumConst(wireName: r'system')
  static const UpdateUserSettingsRequestDtoThemePreferenceEnum system = _$updateUserSettingsRequestDtoThemePreferenceEnum_system;

  static Serializer<UpdateUserSettingsRequestDtoThemePreferenceEnum> get serializer => _$updateUserSettingsRequestDtoThemePreferenceEnumSerializer;

  const UpdateUserSettingsRequestDtoThemePreferenceEnum._(String name): super(name);

  static BuiltSet<UpdateUserSettingsRequestDtoThemePreferenceEnum> get values => _$updateUserSettingsRequestDtoThemePreferenceEnumValues;
  static UpdateUserSettingsRequestDtoThemePreferenceEnum valueOf(String name) => _$updateUserSettingsRequestDtoThemePreferenceEnumValueOf(name);
}

class UpdateUserSettingsRequestDtoLocaleEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'de')
  static const UpdateUserSettingsRequestDtoLocaleEnum de = _$updateUserSettingsRequestDtoLocaleEnum_de;
  @BuiltValueEnumConst(wireName: r'en')
  static const UpdateUserSettingsRequestDtoLocaleEnum en = _$updateUserSettingsRequestDtoLocaleEnum_en;

  static Serializer<UpdateUserSettingsRequestDtoLocaleEnum> get serializer => _$updateUserSettingsRequestDtoLocaleEnumSerializer;

  const UpdateUserSettingsRequestDtoLocaleEnum._(String name): super(name);

  static BuiltSet<UpdateUserSettingsRequestDtoLocaleEnum> get values => _$updateUserSettingsRequestDtoLocaleEnumValues;
  static UpdateUserSettingsRequestDtoLocaleEnum valueOf(String name) => _$updateUserSettingsRequestDtoLocaleEnumValueOf(name);
}

class UpdateUserSettingsRequestDtoDocumentsViewEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'list')
  static const UpdateUserSettingsRequestDtoDocumentsViewEnum list = _$updateUserSettingsRequestDtoDocumentsViewEnum_list;
  @BuiltValueEnumConst(wireName: r'folders')
  static const UpdateUserSettingsRequestDtoDocumentsViewEnum folders = _$updateUserSettingsRequestDtoDocumentsViewEnum_folders;
  @BuiltValueEnumConst(wireName: r'data')
  static const UpdateUserSettingsRequestDtoDocumentsViewEnum data = _$updateUserSettingsRequestDtoDocumentsViewEnum_data;
  @BuiltValueEnumConst(wireName: r'deadlines')
  static const UpdateUserSettingsRequestDtoDocumentsViewEnum deadlines = _$updateUserSettingsRequestDtoDocumentsViewEnum_deadlines;

  static Serializer<UpdateUserSettingsRequestDtoDocumentsViewEnum> get serializer => _$updateUserSettingsRequestDtoDocumentsViewEnumSerializer;

  const UpdateUserSettingsRequestDtoDocumentsViewEnum._(String name): super(name);

  static BuiltSet<UpdateUserSettingsRequestDtoDocumentsViewEnum> get values => _$updateUserSettingsRequestDtoDocumentsViewEnumValues;
  static UpdateUserSettingsRequestDtoDocumentsViewEnum valueOf(String name) => _$updateUserSettingsRequestDtoDocumentsViewEnumValueOf(name);
}

class UpdateUserSettingsRequestDtoLabelsViewEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'cards')
  static const UpdateUserSettingsRequestDtoLabelsViewEnum cards = _$updateUserSettingsRequestDtoLabelsViewEnum_cards;
  @BuiltValueEnumConst(wireName: r'list')
  static const UpdateUserSettingsRequestDtoLabelsViewEnum list = _$updateUserSettingsRequestDtoLabelsViewEnum_list;

  static Serializer<UpdateUserSettingsRequestDtoLabelsViewEnum> get serializer => _$updateUserSettingsRequestDtoLabelsViewEnumSerializer;

  const UpdateUserSettingsRequestDtoLabelsViewEnum._(String name): super(name);

  static BuiltSet<UpdateUserSettingsRequestDtoLabelsViewEnum> get values => _$updateUserSettingsRequestDtoLabelsViewEnumValues;
  static UpdateUserSettingsRequestDtoLabelsViewEnum valueOf(String name) => _$updateUserSettingsRequestDtoLabelsViewEnumValueOf(name);
}

class UpdateUserSettingsRequestDtoSchemasViewEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'cards')
  static const UpdateUserSettingsRequestDtoSchemasViewEnum cards = _$updateUserSettingsRequestDtoSchemasViewEnum_cards;
  @BuiltValueEnumConst(wireName: r'list')
  static const UpdateUserSettingsRequestDtoSchemasViewEnum list = _$updateUserSettingsRequestDtoSchemasViewEnum_list;

  static Serializer<UpdateUserSettingsRequestDtoSchemasViewEnum> get serializer => _$updateUserSettingsRequestDtoSchemasViewEnumSerializer;

  const UpdateUserSettingsRequestDtoSchemasViewEnum._(String name): super(name);

  static BuiltSet<UpdateUserSettingsRequestDtoSchemasViewEnum> get values => _$updateUserSettingsRequestDtoSchemasViewEnumValues;
  static UpdateUserSettingsRequestDtoSchemasViewEnum valueOf(String name) => _$updateUserSettingsRequestDtoSchemasViewEnumValueOf(name);
}

class UpdateUserSettingsRequestDtoConnectorsViewEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'cards')
  static const UpdateUserSettingsRequestDtoConnectorsViewEnum cards = _$updateUserSettingsRequestDtoConnectorsViewEnum_cards;
  @BuiltValueEnumConst(wireName: r'list')
  static const UpdateUserSettingsRequestDtoConnectorsViewEnum list = _$updateUserSettingsRequestDtoConnectorsViewEnum_list;

  static Serializer<UpdateUserSettingsRequestDtoConnectorsViewEnum> get serializer => _$updateUserSettingsRequestDtoConnectorsViewEnumSerializer;

  const UpdateUserSettingsRequestDtoConnectorsViewEnum._(String name): super(name);

  static BuiltSet<UpdateUserSettingsRequestDtoConnectorsViewEnum> get values => _$updateUserSettingsRequestDtoConnectorsViewEnumValues;
  static UpdateUserSettingsRequestDtoConnectorsViewEnum valueOf(String name) => _$updateUserSettingsRequestDtoConnectorsViewEnumValueOf(name);
}

class UserSettingsResponseDtoConnectorSidesEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'source')
  static const UserSettingsResponseDtoConnectorSidesEnum source_ = _$userSettingsResponseDtoConnectorSidesEnum_source_;
  @BuiltValueEnumConst(wireName: r'sink')
  static const UserSettingsResponseDtoConnectorSidesEnum sink = _$userSettingsResponseDtoConnectorSidesEnum_sink;

  static Serializer<UserSettingsResponseDtoConnectorSidesEnum> get serializer => _$userSettingsResponseDtoConnectorSidesEnumSerializer;

  const UserSettingsResponseDtoConnectorSidesEnum._(String name): super(name);

  static BuiltSet<UserSettingsResponseDtoConnectorSidesEnum> get values => _$userSettingsResponseDtoConnectorSidesEnumValues;
  static UserSettingsResponseDtoConnectorSidesEnum valueOf(String name) => _$userSettingsResponseDtoConnectorSidesEnumValueOf(name);
}


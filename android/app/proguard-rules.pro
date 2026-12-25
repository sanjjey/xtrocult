-keepattributes *Annotation*
-keepclassmembers class * {
    @kotlinx.serialization.Serializable <fields>;
}
-keep,allowobfuscation,allowshrinking class kotlinx.serialization.Serializable
-keep,allowobfuscation,allowshrinking class kotlinx.serialization.KSerializer

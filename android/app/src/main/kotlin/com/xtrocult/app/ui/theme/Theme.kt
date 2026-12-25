package com.xtrocult.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

val CanvasDark = Color(0xFF0C0D10)
val SurfaceDark = Color(0xFF15171C)
val ElevatedDark = Color(0xFF1D2027)
val BorderSubtle = Color(0x1FFFFFFF)
val InkLight = Color(0xFFF4F1EA)
val MutedGray = Color(0xFF9CA0AB)
val AmberFilm = Color(0xFFE5A93C)
val Terracotta = Color(0xFFD96B43)
val Sage = Color(0xFF59A97B)

private val XtrocultDarkScheme = darkColorScheme(
    primary = AmberFilm,
    onPrimary = CanvasDark,
    secondary = Terracotta,
    onSecondary = InkLight,
    tertiary = Sage,
    background = CanvasDark,
    onBackground = InkLight,
    surface = SurfaceDark,
    onSurface = InkLight,
    surfaceVariant = ElevatedDark,
    onSurfaceVariant = MutedGray,
    outline = BorderSubtle,
    error = Terracotta,
    onError = InkLight,
)

private val XtrocultTypography = Typography(
    headlineLarge = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Normal,
        fontSize = 30.sp,
        lineHeight = 36.sp,
        color = InkLight,
    ),
    headlineMedium = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Normal,
        fontSize = 24.sp,
        lineHeight = 30.sp,
        color = InkLight,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
        color = InkLight,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        color = InkLight,
    ),
    bodySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 17.sp,
        color = MutedGray,
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 14.sp,
    ),
)

@Composable
fun XtrocultTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = XtrocultDarkScheme,
        typography = XtrocultTypography,
        content = content,
    )
}

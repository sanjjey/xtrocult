package com.xtrocult.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.Group
import androidx.compose.material.icons.outlined.Inbox
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.xtrocult.app.ui.screens.CreateProjectScreen
import com.xtrocult.app.ui.screens.DiscoveryScreen
import com.xtrocult.app.ui.screens.InboxScreen
import com.xtrocult.app.ui.screens.PeopleScreen
import com.xtrocult.app.ui.screens.PersonDetailScreen
import com.xtrocult.app.ui.screens.ProfileAndAuthScreen
import com.xtrocult.app.ui.screens.ProjectDetailScreen
import com.xtrocult.app.ui.screens.ProjectsScreen
import com.xtrocult.app.ui.state.AppViewModel
import com.xtrocult.app.ui.theme.AmberFilm
import com.xtrocult.app.ui.theme.CanvasDark
import com.xtrocult.app.ui.theme.MutedGray
import com.xtrocult.app.ui.theme.SurfaceDark
import com.xtrocult.app.ui.theme.XtrocultTheme
import kotlinx.serialization.Serializable

@Serializable object DiscoveryRoute
@Serializable object ProjectsRoute
@Serializable object CreateProjectRoute
@Serializable data class ProjectDetailRoute(val projectId: Int)
@Serializable object PeopleRoute
@Serializable data class PersonDetailRoute(val userId: Int)
@Serializable object InboxRoute
@Serializable object ProfileRoute

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            XtrocultTheme {
                XtrocultAppRoot()
            }
        }
    }
}

@Composable
fun XtrocultAppRoot(viewModel: AppViewModel = viewModel()) {
    val navController = rememberNavController()
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentDest = backStackEntry?.destination

    LaunchedEffect(Unit) {
        viewModel.toastEvents.collect { msg ->
            snackbarHostState.showSnackbar(msg)
        }
    }

    val topLevelItems = listOf(
        Triple("Discover", Icons.Outlined.Explore, DiscoveryRoute),
        Triple("Projects", Icons.Outlined.Movie, ProjectsRoute),
        Triple("People", Icons.Outlined.Group, PeopleRoute),
        Triple("Inbox", Icons.Outlined.Inbox, InboxRoute),
        Triple("Profile", Icons.Outlined.Person, ProfileRoute),
    )

    val showBottomBar = topLevelItems.any { (_, _, route) ->
        currentDest?.hasRoute(route::class) == true
    }

    Scaffold(
        containerColor = CanvasDark,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(containerColor = SurfaceDark) {
                    topLevelItems.forEach { (label, icon, route) ->
                        val selected = currentDest?.hasRoute(route::class) == true
                        NavigationBarItem(
                            selected = selected,
                            onClick = {
                                navController.navigate(route) {
                                    popUpTo(navController.graph.findStartDestination().id) {
                                        saveState = true
                                    }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = { Icon(icon, contentDescription = label) },
                            label = { Text(label) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = AmberFilm,
                                selectedTextColor = AmberFilm,
                                unselectedIconColor = MutedGray,
                                unselectedTextColor = MutedGray,
                                indicatorColor = AmberFilm.copy(alpha = 0.14f),
                            ),
                        )
                    }
                }
            }
        },
    ) { padding ->
        NavHost(
            navController = navController,
            startDestination = DiscoveryRoute,
            modifier = Modifier.padding(padding),
        ) {
            composable<DiscoveryRoute> {
                DiscoveryScreen(
                    state = state,
                    onExploreProjects = { navController.navigate(ProjectsRoute) },
                    onExplorePeople = { navController.navigate(PeopleRoute) },
                    onCreateProject = { navController.navigate(CreateProjectRoute) },
                    onProjectClick = { navController.navigate(ProjectDetailRoute(it)) },
                    onPersonClick = { navController.navigate(PersonDetailRoute(it)) },
                    onRetry = {
                        viewModel.refreshProjects()
                        viewModel.refreshPeople()
                    },
                )
            }
            composable<ProjectsRoute> {
                ProjectsScreen(
                    state = state,
                    onFilter = { q, genre, comp ->
                        viewModel.refreshProjects(q = q, genre = genre, compensation = comp)
                    },
                    onProjectClick = { navController.navigate(ProjectDetailRoute(it)) },
                    onCreateProject = { navController.navigate(CreateProjectRoute) },
                )
            }
            composable<CreateProjectRoute> {
                CreateProjectScreen(
                    state = state,
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onCreated = { newId ->
                        navController.popBackStack()
                        navController.navigate(ProjectDetailRoute(newId))
                    },
                    onRequireAuth = { navController.navigate(ProfileRoute) },
                )
            }
            composable<ProjectDetailRoute> { entry ->
                val args: ProjectDetailRoute = entry.toRoute()
                ProjectDetailScreen(
                    projectId = args.projectId,
                    state = state,
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onOpenPerson = { navController.navigate(PersonDetailRoute(it)) },
                    onRequireAuth = { navController.navigate(ProfileRoute) },
                )
            }
            composable<PeopleRoute> {
                PeopleScreen(
                    state = state,
                    onFilter = { q, role -> viewModel.refreshPeople(q = q, role = role) },
                    onPersonClick = { navController.navigate(PersonDetailRoute(it)) },
                )
            }
            composable<PersonDetailRoute> { entry ->
                val args: PersonDetailRoute = entry.toRoute()
                PersonDetailScreen(
                    userId = args.userId,
                    state = state,
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onOpenChat = { convId ->
                        viewModel.selectConversation(convId)
                        navController.navigate(InboxRoute)
                    },
                    onRequireAuth = { navController.navigate(ProfileRoute) },
                )
            }
            composable<InboxRoute> {
                InboxScreen(
                    state = state,
                    viewModel = viewModel,
                    onOpenProject = { navController.navigate(ProjectDetailRoute(it)) },
                    onRequireAuth = { navController.navigate(ProfileRoute) },
                )
            }
            composable<ProfileRoute> {
                ProfileAndAuthScreen(state = state, viewModel = viewModel)
            }
        }
    }
}

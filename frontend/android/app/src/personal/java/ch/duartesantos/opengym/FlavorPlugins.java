package ch.duartesantos.opengym;

/** Raef's Colossus installs its own updates; its page stays off the network. */
final class FlavorPlugins {
    private FlavorPlugins() {}

    static void register(MainActivity activity) {
        activity.registerFlavorPlugin(PageNetworkPlugin.class);
        activity.registerFlavorPlugin(GitHubReleasesPlugin.class);
        activity.registerFlavorPlugin(InstallPlugin.class);
    }
}

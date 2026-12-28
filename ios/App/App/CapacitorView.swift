import SwiftUI
import UIKit
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        KidViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Hält Systemgesten am Rand zurück, damit ein Kind die App nicht aus Versehen verlässt.
class KidViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(KidLockPlugin())
    }

    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }
}

/// iOS erlaubt keiner App, sich selbst zu sperren. Dafür gibt es den „Geführten Zugriff“, den Eltern
/// mit der Seitentaste starten. Das Plugin meldet nur, ob er läuft.
@objc(KidLockPlugin)
class KidLockPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "KidLockPlugin"
    let jsName = "KidLock"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "lock", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlock", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSecuritySettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "vibrate", returnType: CAPPluginReturnPromise)
    ]

    @objc func lock(_ call: CAPPluginCall) { call.resolve() }

    @objc func unlock(_ call: CAPPluginCall) { call.resolve() }

    @objc func openSecuritySettings(_ call: CAPPluginCall) { call.resolve() }

    @objc func status(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["locked": UIAccessibility.isGuidedAccessEnabled])
        }
    }

    @objc func vibrate(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            UINotificationFeedbackGenerator().notificationOccurred(.success)
            call.resolve()
        }
    }
}

// Prints the average CPU die temperature in °C every 3 seconds (Apple silicon, no admin rights needed).
import Foundation
@_silgen_name("IOHIDEventSystemClientCreate") func HIDCreate(_ a: CFAllocator?) -> Unmanaged<AnyObject>?
@_silgen_name("IOHIDEventSystemClientSetMatching") func HIDMatch(_ c: AnyObject, _ m: CFDictionary) -> Int32
@_silgen_name("IOHIDEventSystemClientCopyServices") func HIDServices(_ c: AnyObject) -> Unmanaged<CFArray>?
@_silgen_name("IOHIDServiceClientCopyProperty") func HIDProp(_ s: AnyObject, _ k: CFString) -> Unmanaged<AnyObject>?
@_silgen_name("IOHIDServiceClientCopyEvent") func HIDEvent(_ s: AnyObject, _ t: Int64, _ o: Int32, _ ts: Int64) -> Unmanaged<AnyObject>?
@_silgen_name("IOHIDEventGetFloatValue") func HIDFloat(_ e: AnyObject, _ f: Int32) -> Double
setvbuf(stdout, nil, _IOLBF, 0)
guard let client = HIDCreate(kCFAllocatorDefault)?.takeRetainedValue() else { exit(1) }
_ = HIDMatch(client, ["PrimaryUsagePage": 0xff00, "PrimaryUsage": 5] as CFDictionary)
while true {
    autoreleasepool {
        var temps: [Double] = []
        for s in (HIDServices(client)?.takeRetainedValue() as? [AnyObject]) ?? [] {
            let name = (HIDProp(s, "Product" as CFString)?.takeRetainedValue() as? String) ?? ""
            guard name.contains("tdie"), let e = HIDEvent(s, 15, 0, 0)?.takeRetainedValue() else { continue }
            let t = HIDFloat(e, 15 << 16); if t > 5 && t < 130 { temps.append(t) }
        }
        print(temps.isEmpty ? "0" : String(format: "%.1f", temps.reduce(0, +) / Double(temps.count)))
    }
    sleep(3)
}

// Run in the game folder with node tools/cards.mjs | swift tools/cards.swift
import AppKit
import CoreGraphics
import ImageIO

struct Card:Decodable {let word, sheet:String; let rect:[Int]}
struct Row:Decodable {let label, example, position:String; let cards:[Card]}
let rows=try JSONDecoder().decode([Row].self,from:FileHandle.standardInput.readDataToEndOfFile())
var page=CGRect(x:0,y:0,width:612,height:792)
let file=URL(fileURLWithPath:"Maeve Cards.pdf")
let pdf=CGContext(file as CFURL, mediaBox:&page,nil)!
let plum=NSColor(srgbRed:0.32,green:0.10,blue:0.30,alpha:1)
let rose=NSColor(srgbRed:0.76,green:0.06,blue:0.34,alpha:1)
let light=NSColor(srgbRed:0.6,green:0.45,blue:0.54,alpha:1)
var images=[String:CGImage]()
func art(_ file:String,_ box:[Int],_ rect:CGRect) {
    if images[file]==nil {
        let url=URL(fileURLWithPath:"assets/"+file+".png")
        let src=CGImageSourceCreateWithURL(url as CFURL,nil)!
        images[file]=CGImageSourceCreateImageAtIndex(src,0,nil)!
    }
    let image=images[file]!.cropping(to:CGRect(x:box[0],y:box[1],width:box[2],height:box[3]))!
    let scale=min(rect.width/CGFloat(image.width),rect.height/CGFloat(image.height))
    let w=CGFloat(image.width)*scale,h=CGFloat(image.height)*scale
    pdf.draw(image,in:CGRect(x:rect.midX-w/2,y:792-rect.midY-h/2,width:w,height:h))
}
func text(_ marked:String,_ x:CGFloat,_ y:CGFloat,_ size:CGFloat,_ color:NSColor,_ width:CGFloat=542) {
    let parts=marked.split(omittingEmptySubsequences:false,whereSeparator:{$0=="[" || $0=="]"})
    var pt=size
    var str=NSMutableAttributedString()
    while true {
        str=NSMutableAttributedString()
        let font=NSFont(name:"ArialRoundedMTBold",size:pt) ?? NSFont.boldSystemFont(ofSize:pt)
        for (i,part) in parts.enumerated() {
            str.append(NSAttributedString(string:String(part), attributes:[.font:font,.foregroundColor:i%2==1 ? rose:color]))
        }
        if str.size().width<=width || pt<9 {break}
        pt-=0.5
    }
    str.draw(at:NSPoint(x:x-str.size().width/2,y:792-y-str.size().height/2))
}
func line(_ x:CGFloat,_ y:CGFloat,_ x2:CGFloat,_ y2:CGFloat){
    pdf.setLineDash(phase:0,lengths:[3,3])
    pdf.setStrokeColor(light.cgColor)
    pdf.setLineWidth(0.65)
    pdf.move(to:CGPoint(x:x,y:792-y))
    pdf.addLine(to:CGPoint(x:x2,y:792-y2))
    pdf.strokePath()
}
func begin(){
    pdf.beginPDFPage(nil)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current=NSGraphicsContext(cgContext:pdf,flipped:false)
}
func end(){
    NSGraphicsContext.restoreGraphicsState()
    pdf.endPDFPage()
}
begin()
text("Maeve’s silly hats",306,58,34,rose)
text("Mimi the mummy needs a hat. Can Princess Maeve help?",306,98,17,plum)
text("Start with pages 1 and 2. Cut out the cards on page 2.",306,139,14,plum)
text("Show m and hum mmm, like Maeve. Offer moon and sock. Say both slowly.",306,162,14,plum)
text("Let Maeve point, hum, or watch you put a picture on Mimi’s head.",306,185,14,plum)
text("If the sock wins, try “A sock hat! Sssock. Now let’s try mmmmoon!”",306,208,14,plum)
let edge=NSBezierPath(roundedRect:NSRect(x:238,y:792-405,width:136,height:158),xRadius:16,yRadius:16)
light.setStroke()
edge.lineWidth=1
edge.setLineDash([4,5],count:2,phase:0)
edge.stroke()
text("Place a hat",306,311,16,rose,125)
text("here",306,334,16,rose,125)
art("friends",[785,47,748,928],CGRect(x:189,y:399,width:260,height:312))
art("friends",[0,0,733,1024],CGRect(x:46,y:481,width:145,height:203))
text("Make up a silly dance. Stop whenever she’s ready.",306,745,15,plum)
end()

for start in stride(from:0,to:rows.count,by:4) {
    begin()
    text("Maeve’s silly hats",178,43,22,plum,281)
    text("Sound cards   ·   \(start/4+2)",476,43,13,rose,195)
    let count=min(4,rows.count-start)
    for i in 0...count {line(34,76+CGFloat(i)*158,578,76+CGFloat(i)*158)}
    for i in 0...4 {line(34+CGFloat(i)*136,76,34+CGFloat(i)*136,76+CGFloat(count)*158)}
    for i in 0..<count {
        let row=rows[start+i]
        let y=76+CGFloat(i)*158
        text(row.label,102,y+54,68,rose,117)
        let prompt=row.position=="first" ? "Start of" : row.position=="last" ? "End of" : "Sound in"
        text(prompt,102,y+103,12,plum,118)
        text(row.example,102,y+127,19,plum,118)
        for (j,card) in row.cards.enumerated() {
            let x=CGFloat(j)*136+170
            art(card.sheet,card.rect,CGRect(x:x+15,y:y+12,width:106,height:103))
            text(card.word,x+68,y+132,18,plum,119)
        }
    }
    text("Cut along the dotted lines. Pick one row and borrow a silly hat from another row.",306,732,13,plum)
    text("Say the picture names together and listen for the sound in pink.",306,751,13,plum)
    end()
}
pdf.closePDF()

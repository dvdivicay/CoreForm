using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Speech.AudioFormat;
using System.Speech.Recognition;
using System.Speech.Synthesis;
using System.Web.Script.Serialization;

class CoreSpeech {
    static string[] Voices() {
        using (var s = new SpeechSynthesizer())
            return s.GetInstalledVoices().Where(v => v.Enabled).Select(v => v.VoiceInfo.Name).ToArray();
    }

    static byte[] Speak(string text, string voice, int rate) {
        using (var s = new SpeechSynthesizer())
        using (var buffer = new MemoryStream()) {
            if (voice.Length > 0) s.SelectVoice(voice);
            s.Rate = rate;
            s.SetOutputToWaveStream(buffer);
            s.Speak(text);
            s.SetOutputToNull();
            return buffer.ToArray();
        }
    }

    static object Hear(byte[] audio, string recognizer, bool wake, bool wav) {
        using (var engine = new SpeechRecognitionEngine(recognizer))
        using (var input = new MemoryStream(audio)) {
            if (wake) {
                var g = new GrammarBuilder();
                g.Culture = engine.RecognizerInfo.Culture;
                g.Append(new Choices("hey core", "okay core"));
                engine.LoadGrammar(new Grammar(g));
            } else {
                engine.LoadGrammar(new DictationGrammar());
            }
            if (wav) engine.SetInputToWaveStream(input);
            else engine.SetInputToAudioStream(input, new SpeechAudioFormatInfo(16000, AudioBitsPerSample.Sixteen, AudioChannel.Mono));
            engine.EndSilenceTimeout = TimeSpan.FromSeconds(1.4);
            engine.EndSilenceTimeoutAmbiguous = TimeSpan.FromSeconds(1.6);
            var r = engine.Recognize(TimeSpan.FromSeconds(4));
            return new {text = r == null ? "" : r.Text, confidence = r == null ? 0 : r.Confidence};
        }
    }

    static int Main() {
        Console.InputEncoding = new UTF8Encoding(false);
        Console.OutputEncoding = new UTF8Encoding(false);
        try {
            var json = new JavaScriptSerializer { MaxJsonLength = 4000000 };
            var p = json.Deserialize<Request>(Console.In.ReadToEnd());
            object result;
            switch (p.action) {
                case "catalog":
                    result = new {voices = Voices(), engines = SpeechRecognitionEngine.InstalledRecognizers().Select(r=>new {id=r.Id, language=r.Culture.Name}).ToArray()};
                    break;
                case "speak":
                    result = Convert.ToBase64String(Speak(p.data, p.name, p.rate));
                    break;
                case "wake":
                case "listen":
                    result = Hear(Convert.FromBase64String(p.data), p.name, p.action == "wake", false);
                    break;
                case "check":
                    var clip = Speak(p.data, "", 0);
                    result = Hear(clip,p.name,false,true);
                    break;
                default: return 2;
            }
            Console.Write(json.Serialize(result));
            return 0;
        } catch { return 1; }
    }
    public class Request {
        public string action { get; set; }
        public string name { get; set; }
        public string data { get; set; }
        public int rate { get; set; }
    }
}
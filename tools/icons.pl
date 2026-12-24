# 이모지 → 선 아이콘(SVG) 변환. gen-site.pl 의 spit() 이 .html 을 쓸 때 iconize() 를 부름.
# 아이콘 모양은 lucide(ISC 라이선스) 계열 선 아이콘을 단순화한 것. 굵기 1.75, 글자색을 따라감.
use strict; use warnings; use utf8;
use Encode qw(decode encode);

my %P = (
  ext    => '<path d="M7 17 17 7M8 7h9v9"/>',
  phone  => '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  play   => '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  pc     => '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  game   => '<rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>',
  card   => '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  book   => '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  scale  => '<path d="M12 3v18M7 21h10M4 7h16M4 7l-3 7a3.5 3.5 0 0 0 6 0zM20 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
  folder => '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  box    => '<path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
  film   => '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  search => '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.5-4.5"/>',
  shield => '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  mega   => '<path d="M3 10v4l13 5V5zM16 9a3 3 0 0 1 0 6M7 15l1 5h3l-1-4"/>',
  money  => '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  build  => '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  store  => '<path d="M3 9 5 4h14l2 5M3 9h18M4 9v11h16V9M9 20v-6h6v6"/>',
  calc   => '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01M16 19h.01"/>',
  books  => '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  bulb   => '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
  hidden => '<path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c7 0 10 7 10 7a13 13 0 0 1-1.7 2.7M6.6 6.6A13 13 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>',
  bank   => '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2l9 5H3z"/>',
  help   => '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  news   => '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9h4M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
  tri    => '<path d="M12 3 22 20H2z"/><path d="M7 14h10M9.5 9.5h5"/>',
  mute   => '<path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/>',
  sound  => '<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  doc    => '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  call   => '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  tool   => '<path d="M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3L16.7 8.3a4 4 0 0 0-2-2z"/>',
  mail   => '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  camera => '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  pen    => '<path d="M12 20h9M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  alert  => '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  target => '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  star   => '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  cart   => '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2 2h2l2.6 12.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L22 6H5.1"/>',
  people => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/><circle cx="9" cy="7" r="4"/>',
  cal    => '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  dice   => '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M16 16h.01M12 12h.01M16 8h.01M8 16h.01"/>',
  ban    => '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  food   => '<path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zm0 0v7"/>',
  check  => '<circle cx="12" cy="12" r="10"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  tag    => '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><path d="M7.5 7.5h.01"/>',
  cut    => '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  undo   => '<path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  wait   => '<path d="M5 22h14M5 2h14M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2"/>',
  clip   => '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
  down   => '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  chart  => '<path d="M3 3v18h18M7 16l4-4 4 4 6-6"/>',
  heart  => '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  award  => '<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/>',
  chat   => '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
  o      => q{<circle cx="12" cy="12" r="8"/>},
  x      => q{<path d="M18 6 6 18M6 6l12 12"/>},
  print  => q{<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>},
  siren  => q{<path d="M7 18v-6a5 5 0 0 1 10 0v6M5 21h14M12 3v1M4.2 6.2l.7.7M19.8 6.2l-.7.7M2 12h1M21 12h1"/>},
  tick   => q{<path d="M20 6 9 17l-5-5"/>},
  link   => q{<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>},
  person => q{<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>},
);

# 이모지 → 아이콘 이름. 이름이 '' 이면 아이콘 없이 지움(장식용).
my %E = (
  '↗'=>'ext', '📱'=>'phone', '▶'=>'play', '🖥'=>'pc', '🎮'=>'game', '💳'=>'card', '📖'=>'book', '⚖'=>'scale',
  '🗂'=>'folder', '📦'=>'box', '🎬'=>'film', '🔍'=>'search', '🔎'=>'search', '🛡'=>'shield', '📢'=>'mega',
  '💰'=>'money', '💵'=>'money', '🏗'=>'build', '🏪'=>'store', '🏬'=>'store', '🧮'=>'calc', '📚'=>'books', '📘'=>'books',
  '💡'=>'bulb', '🕳'=>'hidden', '🏦'=>'bank', '🏛'=>'bank', '❓'=>'help', '📰'=>'news', '🔺'=>'tri',
  '🔇'=>'mute', '🔊'=>'sound', '🧾'=>'doc', '📄'=>'doc', '📑'=>'doc', '📝'=>'pen', '✍'=>'pen', '📞'=>'call',
  '🧰'=>'tool', '🔧'=>'tool', '✉'=>'mail', '📮'=>'mail', '📸'=>'camera', '🚨'=>'alert', '🎯'=>'target', '★'=>'star',
  '🛒'=>'cart', '🤝'=>'people', '🗓'=>'cal', '🎲'=>'dice', '🛑'=>'ban', '🙅'=>'ban', '🍗'=>'food', '✅'=>'check',
  '🏷'=>'tag', '✂'=>'cut', '↩'=>'undo', '⏳'=>'wait', '📎'=>'clip', '⬇'=>'down', '📈'=>'chart', '📊'=>'chart',
  '🕊'=>'heart', '🏆'=>'award', '💬'=>'chat', '✨'=>'', '🆕'=>'',
  '👥'=>'people', '✔'=>'tick', '📋'=>'doc', '🎉'=>'', '🏢'=>'build', '🏭'=>'build', '🎨'=>'pen', '✏'=>'pen',
  '🔗'=>'link', '📒'=>'books', '💻'=>'pc', '🧑'=>'person', '🚀'=>'', '🎥'=>'film', '📨'=>'mail', '📩'=>'mail',
  '✋'=>'ban', '🃏'=>'card', '⚠'=>'alert', '⭕'=>'o', '❌'=>'x', '🖨'=>'print', '🚓'=>'siren',
);
my $RE = join '|', map { quotemeta } sort { length $b <=> length $a } keys %E;
$RE = qr/(?:$RE)\x{FE0F}?/;

sub svg_icon {
  my $n = shift; my $p = $P{$n} or return '';
  qq{<svg class="ic" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.14em;flex:none">$p</svg>};
}
sub icon_js { my $s = svg_icon(shift); $s =~ s/'/\\'/g; $s }   # 자바스크립트 문자열용

sub _one  { my ($k, $sp) = @_; $k =~ s/\x{FE0F}//g; my $n = $E{$k}; (defined $n && $n ne '') ? svg_icon($n).$sp : '' }
sub _text { my $t = shift; $t =~ s/($RE)(\s?)/_one($1, $2)/ge; $t }
sub _attr { my $t = shift; $t =~ s/$RE\s?//g; $t }

sub iconize {
  my $s = shift; my $was = utf8::is_utf8($s); $s = decode('UTF-8', $s) unless $was;
  my $out = '';
  # <script>/<style> 안은 건드리지 않고, 태그 안(속성)은 이모지만 지우고, 본문은 아이콘으로 바꿈
  while ($s =~ /\G(.*?)(<script\b.*?<\/script>|<style\b.*?<\/style>|<[^>]*>|\z)/gsc) {
    my ($txt, $tag) = ($1, $2);
    $out .= _text($txt);
    if    ($tag =~ /^<style\b/i)  { $tag =~ s/\x{2714}\x{FE0F}?/\x{2713}/g; $out .= $tag }          # 스타일 속 체크 → 일반 ✓ 글자
    elsif ($tag =~ /^<script\b/i) { $tag =~ s/\x{26A0}\x{FE0F}?(\s?)/icon_js('alert').$1/ge; $out .= $tag }   # 계산기 경고문(HTML 문자열)
    else                          { $out .= _attr($tag) }
    last if $tag eq '';
  }
  $was ? $out : encode('UTF-8', $out);
}
1;

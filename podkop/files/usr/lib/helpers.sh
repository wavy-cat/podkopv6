# Check if string is valid IPv4
is_ipv4() {
    local ip="$1"
    local octet='(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])'
    local regex="^(${octet}\.){3}${octet}$"
    [[ "$ip" =~ $regex ]]
}

# Check if string is valid IPv4 with CIDR mask
is_ipv4_cidr() {
    local ip="$1"
    local octet='(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])'
    local regex="^(${octet}\.){3}${octet}/(3[0-2]|2[0-9]|1[0-9]|[0-9])$"
    [[ "$ip" =~ $regex ]]
}

is_ipv4_ip_or_ipv4_cidr() {
    is_ipv4 "$1" || is_ipv4_cidr "$1"
}

# Validates one colon-separated part of an IPv6 address and stores the number
# of 16-bit groups it represents in _IPV6_GROUPS.
_ipv6_validate_part() {
    local part="$1"
    local allow_ipv4="$2"
    local group rest count is_v4

    count=0
    while [ -n "$part" ]; do
        case "$part" in
        *:*)
            group="${part%%:*}"
            rest="${part#*:}"
            ;;
        *)
            group="$part"
            rest=""
            ;;
        esac

        [ -z "$group" ] && return 1

        is_v4=0
        case "$group" in
        *.*) is_v4=1 ;;
        esac

        if [ "$allow_ipv4" -eq 1 ] && [ -z "$rest" ] && [ "$is_v4" -eq 1 ]; then
            is_ipv4 "$group" || return 1
            count=$((count + 2))
        else
            case "$group" in
            *[!0-9A-Fa-f]*) return 1 ;;
            esac
            [ "${#group}" -le 4 ] || return 1
            count=$((count + 1))
        fi

        part="$rest"
    done

    _IPV6_GROUPS=$count
    return 0
}

# Check if string is a valid IPv6 literal (without brackets or zone identifier)
is_ipv6() {
    local ip="$1"
    local has_compression left right left_groups right_groups

    case "$ip" in
    *:*) ;;
    *) return 1 ;;
    esac

    # A pure literal: no brackets, no zone identifier, no whitespace
    case "$ip" in
    *'['* | *']'* | *'%'*) return 1 ;;
    esac
    case "$ip" in
    *[[:space:]]*) return 1 ;;
    esac

    has_compression=0
    case "$ip" in
    *::*) has_compression=1 ;;
    esac

    # Only one "::" is allowed
    case "$ip" in
    *::*::*) return 1 ;;
    esac

    if [ "$has_compression" -eq 1 ]; then
        left="${ip%%::*}"
        right="${ip#*::}"
        case "$left" in *:) return 1 ;; esac
        case "$right" in :*) return 1 ;; esac
    else
        left="$ip"
        right=""
    fi

    left_groups=0
    right_groups=0

    if [ -n "$left" ]; then
        if [ "$has_compression" -eq 1 ]; then
            _ipv6_validate_part "$left" 0 || return 1
        else
            _ipv6_validate_part "$left" 1 || return 1
        fi
        left_groups=$_IPV6_GROUPS
    fi

    if [ -n "$right" ]; then
        _ipv6_validate_part "$right" 1 || return 1
        right_groups=$_IPV6_GROUPS
    fi

    if [ "$has_compression" -eq 1 ]; then
        # "::" must stand for at least one 16-bit group
        [ $((left_groups + right_groups)) -le 7 ] || return 1
        return 0
    fi

    [ $((left_groups + right_groups)) -eq 8 ] || return 1
    return 0
}

# Check if string is a valid IPv6 CIDR
is_ipv6_cidr() {
    local value="$1"

    case "$value" in
    */*) ;;
    *) return 1 ;;
    esac

    local address="${value%/*}"
    local prefix="${value##*/}"

    case "$prefix" in
    '' | *[!0-9]*) return 1 ;;
    esac

    [ "$prefix" -ge 0 ] 2> /dev/null && [ "$prefix" -le 128 ] 2> /dev/null || return 1

    is_ipv6 "$address"
}

# Check if string is an IPv4 or IPv6 literal
is_ip_literal() {
    is_ipv4 "$1" || is_ipv6 "$1"
}

# Check if string is an IPv4/IPv6 address or CIDR
is_ip_or_cidr() {
    is_ipv4 "$1" || is_ipv4_cidr "$1" || is_ipv6 "$1" || is_ipv6_cidr "$1"
}

# Check if string is an IPv6 address or IPv6 CIDR
is_ipv6_ip_or_ipv6_cidr() {
    is_ipv6 "$1" || is_ipv6_cidr "$1"
}

is_domain() {
    local str="$1"
    local regex='^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$'

    [[ "$str" =~ $regex ]]
}

is_domain_suffix() {
    local str="$1"
    local normalized="${str#.}"

    is_domain "$normalized"
}

# Checks if the given string is a valid base64-encoded sequence
is_base64() {
    local str="$1"

    if echo "$str" | base64 -d > /dev/null 2>&1; then
        return 0
    fi
    return 1
}

# Checks if the given string looks like a Shadowsocks userinfo
is_shadowsocks_userinfo_format() {
    local str="$1"
    local regex='^[^:]+:[^:]+(:[^:]+)?$'

    [[ "$str" =~ $regex ]]
}

# Compares the current package version with the required minimum
is_min_package_version() {
    local current="$1"
    local required="$2"

    local lowest
    lowest="$(printf '%s\n' "$current" "$required" | sort -V | head -n1)"

    [ "$lowest" = "$required" ]
}

# Checks if the given file exists
file_exists() {
    local filepath="$1"

    if [[ -f "$filepath" ]]; then
        return 0
    else
        return 1
    fi
}

# Checks if a service script exists in /etc/init.d
service_exists() {
    local service="$1"

    if [ -x "/etc/init.d/$service" ]; then
        return 0
    else
        return 1
    fi
}

# Returns the inbound tag name by appending the postfix to the given section
get_inbound_tag_by_section() {
    local section="$1"
    local postfix="in"

    echo "$section-$postfix"
}

# Returns the outbound tag name by appending the postfix to the given section
get_outbound_tag_by_section() {
    local section="$1"
    local postfix="out"

    echo "$section-$postfix"
}

# Constructs and returns a domain resolver tag by appending a fixed postfix to the given section
get_domain_resolver_tag() {
    local section="$1"
    local postfix="domain-resolver"

    echo "$section-$postfix"
}

# Converts a comma-separated string into a JSON array string
comma_string_to_json_array() {
    local input="$1"

    if [ -z "$input" ]; then
        echo "[]"
        return
    fi

    local replaced="${input//,/\",\"}"

    echo "[\"$replaced\"]"
}

# Decodes a URL-encoded string
url_decode() {
    local encoded="$1"
    printf '%b' "$(echo "$encoded" | sed 's/+/ /g; s/%/\\x/g')"
}

# Prints the features the installed sing-box reports in the "Features:" line of
# "sing-box version", comma-separated; nothing for a sing-box without that line
sing_box_get_features() {
    sing-box version 2> /dev/null | sed -n 's/^Features:[[:space:]]*//p'
}

# Checks if the installed sing-box reports the given feature
sing_box_has_feature() {
    local feature="$1"

    case ",$(sing_box_get_features)," in
    *",$feature,"*) return 0 ;;
    esac

    return 1
}

# Returns the scheme (protocol) part of a URL
url_get_scheme() {
    local url="$1"
    echo "${url%%://*}"
}

# Extracts the userinfo (username[:password]) part from a URL
url_get_userinfo() {
    local url="$1"
    echo "$url" | sed -n -e 's#^[^:/?]*://##' -e '/@/!d' -e 's/@.*//p'
}

# Extracts the authority (userinfo excluded, path/query/fragment removed) from a URL
url_get_authority() {
    local url="$1"

    url="${url#*://}"
    url="${url%%[/?#]*}"
    # Drop userinfo; use the last '@' so credentials containing '@' do not split the host
    url="${url##*@}"

    echo "$url"
}

# Extracts the host part from a URL (IPv6 hosts are returned without brackets)
url_get_host() {
    local authority
    authority="$(url_get_authority "$1")"

    case "$authority" in
    "["*)
        # Bracketed IPv6: [addr] or [addr]:port
        authority="${authority#[}"
        echo "${authority%%]*}"
        return
        ;;
    esac

    # A bare IPv6 literal has several colons and no port
    if [ "$(printf '%s' "$authority" | tr -cd ':' | wc -c | tr -d ' ')" -gt 1 ]; then
        echo "$authority"
    else
        echo "${authority%%:*}"
    fi
}

# Extracts the port number from a URL (empty string when absent)
url_get_port() {
    local authority
    authority="$(url_get_authority "$1")"

    case "$authority" in
    "["*)
        local rest
        rest="${authority#*]}"
        case "$rest" in
        :*) echo "${rest#:}" ;;
        *) echo "" ;;
        esac
        return
        ;;
    esac

    # A bare IPv6 literal has several colons and no port
    if [ "$(printf '%s' "$authority" | tr -cd ':' | wc -c | tr -d ' ')" -gt 1 ]; then
        echo ""
    else
        case "$authority" in
        *:*) echo "${authority##*:}" ;;
        *) echo "" ;;
        esac
    fi
}

# Extracts the path from a URL (without query or fragment; returns "/" if empty)
url_get_path() {
    local url="$1"
    echo "$url" | sed -n -e 's#^[^:/?]*://##' -e 's#^[^/]*##' -e 's#\([^?]*\).*#\1#p'
}

# Extracts the value of a specific query parameter from a URL
url_get_query_param() {
    local url="$1"
    local param="$2"

    local raw
    raw=$(echo "$url" | sed -n "s/.*[?&]$param=\([^&?#]*\).*/\1/p")

    [ -z "$raw" ] && echo "" && return

    echo "$raw"
}

# Extracts the basename (filename without extension) from a URL
url_get_basename() {
    local url="$1"

    local filename="${url##*/}"
    local basename="${filename%%.*}"

    echo "$basename"
}

# Extracts and returns the file extension from the given URL
url_get_file_extension() {
    local url="$1"

    local basename="${url##*/}"
    case "$basename" in
    *.*) echo "${basename##*.}" ;;
    *) echo "" ;;
    esac
}

# Remove url fragment (everything after the first '#')
url_strip_fragment() {
    local url="$1"

    echo "${url%%#*}"
}

# Decodes and returns a base64-encoded string
base64_decode() {
    local str="$1"
    local decoded_url

    decoded_url="$(echo "$str" | base64 -d 2> /dev/null)"

    echo "$decoded_url"
}

# Generates a unique 16-character ID based on the current timestamp and a random number
gen_id() {
    printf '%s%s' "$(date +%s)" "$RANDOM" | md5sum | cut -c1-16
}

# Adds a missing UCI option with the given value if it does not exist
migration_add_new_option() {
    local package="$1"
    local section="$2"
    local option="$3"
    local value="$4"

    local current
    current="$(uci -q get "$package.$section.$option")"
    if [ -z "$current" ]; then
        log "Adding missing option '$option' with value '$value'"
        uci set "$package.$section.$option=$value"
        uci commit "$package"
        return 0
    else
        return 1
    fi
}

# Migrates a configuration key in an OpenWrt config file from old_key_name to new_key_name
migration_rename_config_key() {
    local config="$1"
    local key_type="$2"
    local old_key_name="$3"
    local new_key_name="$4"

    if grep -q "$key_type $old_key_name" "$config"; then
        log "Deprecated $key_type found: $old_key_name migrating to $new_key_name"
        sed -i "s/$key_type $old_key_name/$key_type $new_key_name/g" "$config"
    fi
}

# Download URL to file
download_to_file() {
    local url="$1"
    local filepath="$2"
    local http_proxy_address="$3"
    local retries="${4:-3}"
    local wait="${5:-2}"
    local attempt success

    success=1
    for attempt in $(seq 1 "$retries"); do
        if [ -n "$http_proxy_address" ]; then
            if http_proxy="http://$http_proxy_address" https_proxy="http://$http_proxy_address" wget -O "$filepath" "$url"; then
                success=0
                break
            fi
        else
            if wget -O "$filepath" "$url"; then
                success=0
                break
            fi
        fi

        log "Attempt $attempt/$retries to download $url failed" "warn"
        sleep "$wait"
    done

    if [ "$success" -ne 0 ]; then
        log "Download $url failed after $retries attempts" "error"
        return 1
    fi

    return 0
}

# Converts Windows-style line endings (CRLF) to Unix-style (LF)
convert_crlf_to_lf() {
    local filepath="$1"

    if grep -q $'\r' "$filepath"; then
        log "File '$filepath' contains CRLF line endings. Converting to LF..." "debug"
        local tmpfile
        tmpfile=$(mktemp)
        tr -d '\r' < "$filepath" > "$tmpfile" && mv "$tmpfile" "$filepath" || rm -f "$tmpfile"
    fi
}

#######################################
# Parses a whitespace-separated string, validates items as either domains
# or IPv4 addresses/subnets, and returns a comma-separated string of valid items.
# Arguments:
#   $1 - Input string (space-separated list of items)
#   $2 - Type of validation ("domains" or "subnets")
# Outputs:
#   Comma-separated string of valid domains or subnets
#######################################
parse_domain_or_subnet_string_to_commas_string() {
    local string="$1"
    local type="$2"
    local tmpfile result

    tmpfile=$(mktemp)
    printf "%s\n" "$string" | sed 's/\/\/.*//' | tr ', ' '\n' | grep -v '^$' > "$tmpfile"

    result="$(parse_domain_or_subnet_file_to_comma_string "$tmpfile" "$type")"
    rm -f "$tmpfile"

    echo "$result"
}

#######################################
# Parses a file line by line, validates entries as either domains or subnets,
# and returns a single comma-separated string of valid items.
# Arguments:
#   $1 - Path to the input file
#   $2 - Type of validation ("domains" or "subnets")
# Outputs:
#   Comma-separated string of valid domains or subnets
#######################################
parse_domain_or_subnet_file_to_comma_string() {
    local filepath="$1"
    local type="$2"

    local result=""
    while IFS= read -r line; do
        line=$(echo "$line" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')

        [ -z "$line" ] && continue

        case "$type" in
        domains)
            if ! is_domain_suffix "$line"; then
                log "'$line' is not a valid domain" "debug"
                continue
            fi
            ;;
        subnets)
            if ! is_ip_or_cidr "$line"; then
                log "'$line' is not an IP address or CIDR" "debug"
                continue
            fi
            ;;
        *)
            log "Unknown type: $type" "error"
            return 1
            ;;
        esac

        if [ -z "$result" ]; then
            result="$line"
        else
            result="$result,$line"
        fi
    done < "$filepath"

    echo "$result"
}